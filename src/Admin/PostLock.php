<?php
/**
 * Post locking for the editor, with WordPress's own lock
 * (`_edit_lock` meta through wp_set_post_lock() / wp_check_post_lock()), so
 * the block and classic editors see the same lock ("This post is being
 * edited by ...") and the Wee-Builder editor sees theirs.
 *
 * - The editor page (Admin\EditorPage::load) takes the lock unless another
 *   user holds it; `&take_over=1` with a valid nonce takes it anyway and
 *   then redirects to the clean editor URL (the app also removes the two
 *   arguments with history.replaceState if they are still there).
 * - The config gets `lock` (EditorConfig): { locked, name, takeOverUrl,
 *   interval }; the app shows a "Being edited by X" banner with a Take over
 *   link while locked.
 * - The app refreshes the lock every `interval` seconds with
 *   `POST /wee-builder/v1/lock/<id>` (WordPress drops a lock after 150 s
 *   without refresh); the answer has the same shape, so a lock taken by
 *   someone else meanwhile shows the banner.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Rest\DocumentController;
use WeeBuilder\Support\EditAccess;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class PostLock {

	/**
	 * Seconds between lock refreshes from the editor.
	 */
	public const INTERVAL = 60;

	/**
	 * Query argument and nonce action prefix for "Take over".
	 */
	public const TAKE_OVER = 'take_over';

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( false === has_action( 'rest_api_init', array( self::class, 'register_routes' ) ) ) {
			add_action( 'rest_api_init', array( self::class, 'register_routes' ) );
		}
	}

	/**
	 * Load wp-admin's lock functions (not loaded for REST requests).
	 */
	private static function load(): void {
		if ( ! function_exists( 'wp_check_post_lock' ) ) {
			require_once ABSPATH . 'wp-admin/includes/post.php';
		}
	}

	/**
	 * Id of the other user holding the lock, or 0.
	 */
	public static function holder( int $post_id ): int {
		self::load();
		$user = wp_check_post_lock( $post_id );

		return $user ? (int) $user : 0;
	}

	/**
	 * Take (or refresh) the lock for the current user unless another user
	 * holds it; $take_over takes it anyway.
	 *
	 * @return array{locked:bool,name:string,takeOverUrl:string,interval:int}
	 */
	public static function acquire( int $post_id, bool $take_over = false ): array {
		self::load();

		if ( $take_over || 0 === self::holder( $post_id ) ) {
			wp_set_post_lock( $post_id );
		}

		return self::state( $post_id );
	}

	/**
	 * Editor page load: take the lock (over, when a valid take over was
	 * asked for). Returns the clean editor URL to redirect to after a take
	 * over, else ''.
	 */
	public static function open( int $post_id ): string {
		if ( self::take_over_requested( $post_id ) ) {
			self::acquire( $post_id, true );

			return EditorPage::url( $post_id );
		}

		self::acquire( $post_id );

		return '';
	}

	/**
	 * Lock state for the editor config and the REST answer.
	 *
	 * @return array{locked:bool,name:string,takeOverUrl:string,interval:int}
	 */
	public static function state( int $post_id ): array {
		$holder = self::holder( $post_id );
		$user   = $holder ? get_userdata( $holder ) : false;

		return array(
			'locked'      => 0 !== $holder,
			'name'        => $user ? (string) $user->display_name : '',
			'takeOverUrl' => $holder ? self::take_over_url( $post_id ) : '',
			'interval'    => self::INTERVAL,
		);
	}

	/**
	 * Editor URL that takes the lock over.
	 */
	public static function take_over_url( int $post_id ): string {
		// Not wp_nonce_url(): that one is HTML-escaped (&amp;) and this URL goes into JSON.
		return add_query_arg(
			array(
				self::TAKE_OVER => '1',
				'_wpnonce'      => wp_create_nonce( self::TAKE_OVER . '_' . $post_id ),
			),
			EditorPage::url( $post_id )
		);
	}

	/**
	 * Whether the current request asks (with a valid nonce) to take over.
	 */
	public static function take_over_requested( int $post_id ): bool {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- the nonce is verified right here.
		if ( empty( $_GET[ self::TAKE_OVER ] ) || ! isset( $_GET['_wpnonce'] ) || ! is_string( $_GET['_wpnonce'] ) ) {
			return false;
		}

		return false !== wp_verify_nonce( sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ), self::TAKE_OVER . '_' . $post_id );
		// phpcs:enable
	}

	/**
	 * `rest_api_init`: POST /wee-builder/v1/lock/<id>.
	 */
	public static function register_routes(): void {
		register_rest_route(
			DocumentController::NAMESPACE,
			'/lock/(?P<id>\d+)',
			array(
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'refresh' ),
					'permission_callback' => array( self::class, 'permission' ),
					'args'                => array(
						'id' => array(
							'type'     => 'integer',
							'minimum'  => 1,
							'required' => true,
						),
					),
				),
			)
		);
	}

	/**
	 * Permission: the user may open the post in the editor.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return true|WP_Error
	 */
	public static function permission( WP_REST_Request $request ): bool|WP_Error {
		$check = EditAccess::check( (int) $request['id'] );

		if ( $check instanceof WP_Error ) {
			$data   = $check->get_error_data();
			$status = is_array( $data ) && isset( $data['status'] ) ? (int) $data['status'] : 403;
			if ( 403 === $status && ! is_user_logged_in() ) {
				$status = rest_authorization_required_code();
			}
			return new WP_Error( $check->get_error_code(), $check->get_error_message(), array( 'status' => $status ) );
		}

		return true;
	}

	/**
	 * POST: refresh our lock (never steals one) and report the state.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public static function refresh( WP_REST_Request $request ): WP_REST_Response {
		return new WP_REST_Response( self::acquire( (int) $request['id'] ), 200 );
	}
}
