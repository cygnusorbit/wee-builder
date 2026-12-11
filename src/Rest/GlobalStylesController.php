<?php
/**
 * REST: the site-wide global styles (Style\GlobalStyles).
 *
 * - GET  /wee-builder/v1/global-styles -> { data, theme, defaults, hasPrevious }
 * - POST /wee-builder/v1/global-styles  body { data } -> { data, saved: true, hasPrevious }
 * - POST /wee-builder/v1/global-styles/revert -> { data, reverted: true, hasPrevious, hasNext }
 * - POST /wee-builder/v1/global-styles/redo   -> { data, redone: true, hasPrevious, hasNext } (409 when nothing was undone)
 *   (P5: up to 10 undo steps; the replaced value becomes a redo step; 409
 *   when there is no earlier save)
 *
 * Permission: `edit_theme_options` (both routes). Cookie auth with an
 * X-WP-Nonce header, like the document routes. The body is sanitized by
 * GlobalStyles::sanitize() (slugs, names, colours, stacks, sizes, at most 50
 * items per list); bodies over 256 KB get 413, a missing `data` 400.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Style\GlobalStyles;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class GlobalStylesController {

	/**
	 * Route path.
	 */
	public const ROUTE = '/global-styles';

	/**
	 * Largest accepted body (bytes).
	 */
	public const MAX_BODY = 262144;

	/**
	 * `rest_api_init`: register the routes.
	 */
	public static function register_routes(): void {
		register_rest_route(
			DocumentController::NAMESPACE,
			self::ROUTE,
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( self::class, 'read' ),
					'permission_callback' => array( self::class, 'permission' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'write' ),
					'permission_callback' => array( self::class, 'permission' ),
				),
			)
		);

		register_rest_route(
			DocumentController::NAMESPACE,
			self::ROUTE . '/revert',
			array(
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'revert' ),
					'permission_callback' => array( self::class, 'permission' ),
				),
			)
		);

		register_rest_route(
			DocumentController::NAMESPACE,
			self::ROUTE . '/redo',
			array(
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'redo' ),
					'permission_callback' => array( self::class, 'permission' ),
				),
			)
		);
	}

	/**
	 * Permission: edit_theme_options.
	 *
	 * @return true|WP_Error
	 */
	public static function permission(): bool|WP_Error {
		if ( current_user_can( 'edit_theme_options' ) ) {
			return true;
		}

		return new WP_Error(
			'rest_forbidden',
			__( 'Sorry, you are not allowed to edit the global styles.', 'wee-builder' ),
			array( 'status' => rest_authorization_required_code() )
		);
	}

	/**
	 * GET: saved tokens, the theme's tokens and the bundled defaults.
	 */
	public static function read(): WP_REST_Response {
		return new WP_REST_Response(
			array(
				'data'        => GlobalStyles::get(),
				'theme'       => GlobalStyles::theme(),
				'managed'     => GlobalStyles::managed(),
				'managedLabels' => GlobalStyles::managed_labels(),
				'defaults'    => GlobalStyles::defaults(),
				'hasPrevious' => GlobalStyles::has_previous(),
				'hasNext'     => GlobalStyles::has_next(),
			),
			200
		);
	}

	/**
	 * POST: sanitize and store.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function write( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		if ( strlen( (string) $request->get_body() ) > self::MAX_BODY ) {
			return new WP_Error( 'rest_too_large', __( 'The global styles are too large.', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$json = $request->get_json_params();
		$data = is_array( $json ) && array_key_exists( 'data', $json ) ? $json['data'] : $request->get_param( 'data' );

		if ( ! is_array( $data ) ) {
			return new WP_Error( 'rest_missing_data', __( 'The request has no global styles.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		return new WP_REST_Response(
			array(
				'data'        => GlobalStyles::save( $data ),
				'saved'       => true,
				'hasPrevious' => GlobalStyles::has_previous(),
				'hasNext'     => GlobalStyles::has_next(),
			),
			200
		);
	}

	/**
	 * POST revert: undo the last save (one level).
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public static function revert(): WP_REST_Response|WP_Error {
		$data = GlobalStyles::revert();

		if ( null === $data ) {
			return new WP_Error( 'wee_builder_no_previous', __( 'There is no earlier save to go back to.', 'wee-builder' ), array( 'status' => 409 ) );
		}

		return new WP_REST_Response(
			array(
				'data'        => $data,
				'reverted'    => true,
				'hasPrevious' => GlobalStyles::has_previous(),
				'hasNext'     => GlobalStyles::has_next(),
			),
			200
		);
	}

	/**
	 * POST redo: bring back the save that was undone last.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public static function redo(): WP_REST_Response|WP_Error {
		$data = GlobalStyles::redo();

		if ( null === $data ) {
			return new WP_Error( 'wee_builder_no_next', __( 'There is no undone save to bring back.', 'wee-builder' ), array( 'status' => 409 ) );
		}

		return new WP_REST_Response(
			array(
				'data'        => $data,
				'redone'      => true,
				'hasPrevious' => GlobalStyles::has_previous(),
				'hasNext'     => GlobalStyles::has_next(),
			),
			200
		);
	}
}
