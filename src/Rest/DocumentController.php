<?php
/**
 * REST API for builder documents (namespace `wee-builder/v1`).
 *
 * - GET  /document/<id>  -> { tree, nonce, converted? } (`converted` =
 *   { blocks, approximated } when the tree is the unsaved conversion of a
 *   page built with the old Gutenberg blocks, Legacy\GutenbergConverter)
 * - POST /document/<id>  body { tree } -> { tree, html_length, saved: true }
 *
 * Permission: the post exists, its type is public and show_ui (attachments
 * excluded) and the user can edit_post it. Cookie auth with an X-WP-Nonce
 * header (wp_rest) works as for core routes. Bodies over MAX_BODY bytes are
 * rejected with 413. A save while another user holds the post lock
 * (Admin\PostLock) is rejected with 409 `wee_builder_locked`, the answer
 * carries `data.lock` (the lock state); the other user has to be taken
 * over first. The `wee_builder_enforce_lock` filter (default true) turns
 * this off.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Admin\PostLock;
use WeeBuilder\Document;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class DocumentController {

	/**
	 * Route namespace.
	 */
	public const NAMESPACE = 'wee-builder/v1';

	/**
	 * Largest accepted request body (bytes).
	 */
	public const MAX_BODY = 2097152;

	/**
	 * `rest_api_init`: register the routes.
	 */
	public static function register_routes(): void {
		register_rest_route(
			self::NAMESPACE,
			'/document/(?P<id>\d+)',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( self::class, 'get_item' ),
					'permission_callback' => array( self::class, 'permission' ),
					'args'                => self::id_arg(),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'update_item' ),
					'permission_callback' => array( self::class, 'permission' ),
					'args'                => self::id_arg(),
				),
			)
		);
	}

	/**
	 * Permission check shared by both methods.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return true|WP_Error
	 */
	public static function permission( WP_REST_Request $request ): bool|WP_Error {
		$post_id = (int) $request['id'];
		$post    = $post_id > 0 ? get_post( $post_id ) : null;

		if ( ! $post ) {
			return new WP_Error( 'rest_post_invalid_id', __( 'Invalid post ID.', 'wee-builder' ), array( 'status' => 404 ) );
		}

		// Same rule as the editor screen, so add-ons can open their own types (wee_builder_supports_post).
		if ( ! \WeeBuilder\Support\EditAccess::supports( $post ) ) {
			return new WP_Error( 'rest_forbidden', __( 'This content type cannot be edited with Wee-Builder.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return new WP_Error( 'rest_forbidden', __( 'Sorry, you are not allowed to edit this post.', 'wee-builder' ), array( 'status' => rest_authorization_required_code() ) );
		}

		return true;
	}

	/**
	 * GET: the stored tree.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public static function get_item( WP_REST_Request $request ): WP_REST_Response {
		$id        = (int) $request['id'];
		$converted = Document::legacy( $id );
		$data      = array(
			'tree'  => null === $converted ? Document::load( $id ) : $converted['tree'],
			'nonce' => wp_create_nonce( 'wp_rest' ),
		);

		if ( null !== $converted ) {
			$data['converted'] = array(
				'blocks'       => $converted['blocks'],
				'approximated' => $converted['approximated'],
			);
		}

		return new WP_REST_Response( $data, 200 );
	}

	/**
	 * POST: save a tree.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function update_item( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		if ( strlen( (string) $request->get_body() ) > self::MAX_BODY ) {
			return new WP_Error( 'rest_too_large', __( 'The document is too large.', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$json = $request->get_json_params();
		$tree = is_array( $json ) && array_key_exists( 'tree', $json ) ? $json['tree'] : $request->get_param( 'tree' );

		if ( ! is_array( $tree ) ) {
			return new WP_Error( 'rest_missing_tree', __( 'The request has no document tree.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$post_id = (int) $request['id'];
		$locked  = self::locked( $post_id );

		if ( $locked instanceof WP_Error ) {
			return $locked;
		}

		$saved = Document::save( $post_id, $tree );

		if ( $saved instanceof WP_Error ) {
			return $saved;
		}

		return new WP_REST_Response(
			array(
				'tree'        => $saved,
				'html_length' => strlen( (string) get_post_field( 'post_content', $post_id, 'raw' ) ),
				'saved'       => true,
			),
			200
		);
	}

	/**
	 * A 409 error when another user holds the post lock, else null.
	 *
	 * @param int $post_id Post id.
	 */
	private static function locked( int $post_id ): ?WP_Error {
		/**
		 * Filters whether saving is refused while another user holds the post lock.
		 *
		 * @param bool $enforce Default true.
		 * @param int  $post_id Post id.
		 */
		if ( ! apply_filters( 'wee_builder_enforce_lock', true, $post_id ) || 0 === PostLock::holder( $post_id ) ) {
			return null;
		}

		$state = PostLock::state( $post_id );

		return new WP_Error(
			'wee_builder_locked',
			'' !== $state['name']
				/* translators: %s: user name */
				? sprintf( __( '%s is editing this page. Take over to save your changes.', 'wee-builder' ), $state['name'] )
				: __( 'Someone else is editing this page. Take over to save your changes.', 'wee-builder' ),
			array(
				'status' => 409,
				'lock'   => $state,
			)
		);
	}

	/**
	 * The id route argument.
	 *
	 * @return array<string,array<string,mixed>>
	 */
	private static function id_arg(): array {
		return array(
			'id' => array(
				'type'     => 'integer',
				'minimum'  => 1,
				'required' => true,
			),
		);
	}
}
