<?php
/**
 * REST: render a (not yet saved) tree for the editor canvas.
 *
 * - POST /wee-builder/v1/render  body { post_id, tree } -> { html, css }
 *
 * The HTML is editor-mode markup (Render\Renderer with the editor flag:
 * `data-wee-id` / `data-wee-type` on every node, `wee-is-empty` on empty
 * containers and columns, placeholders for elements that render nothing).
 * The CSS is the global style tokens (Style\GlobalStyles: the saved ones,
 * or the unsaved draft sent as `global_styles`, sanitized) followed by the
 * document's per-node CSS. Nothing is stored.
 *
 * Permission: Support\EditAccess::check( post_id ) (the post exists, its
 * type can be built with Wee-Builder, the user can edit_post it). Cookie
 * auth with an X-WP-Nonce header, like the document routes. Bodies over
 * DocumentController::MAX_BODY bytes get 413, a missing tree 400.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Frontend;
use WeeBuilder\Render\Renderer;
use WeeBuilder\Style\GlobalStyles;
use WeeBuilder\Style\GoogleFonts;
use WeeBuilder\Support\EditAccess;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class RenderController {

	/**
	 * `rest_api_init`: register the route.
	 */
	public static function register_routes(): void {
		register_rest_route(
			DocumentController::NAMESPACE,
			'/render',
			array(
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'render' ),
					'permission_callback' => array( self::class, 'permission' ),
					'args'                => array(
						'post_id' => array(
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
	 * Permission: the user may open post_id in the editor.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return true|WP_Error
	 */
	public static function permission( WP_REST_Request $request ): bool|WP_Error {
		$check = EditAccess::check( (int) $request['post_id'] );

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
	 * POST: editor-mode HTML and CSS for the tree.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function render( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		if ( strlen( (string) $request->get_body() ) > DocumentController::MAX_BODY ) {
			return new WP_Error( 'rest_too_large', __( 'The document is too large.', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$json = $request->get_json_params();
		$tree = is_array( $json ) && array_key_exists( 'tree', $json ) ? $json['tree'] : $request->get_param( 'tree' );

		if ( ! is_array( $tree ) ) {
			return new WP_Error( 'rest_missing_tree', __( 'The request has no document tree.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		/**
		 * Fires before an editor render, with the document being edited (wee-patch-972).
		 *
		 * @param int $post_id Document id.
		 */
		do_action( 'wee_builder_render_document', (int) $request['post_id'] );

		$out    = ( new Renderer( null, true ) )->render_with_css( $tree );
		$draft  = is_array( $json ) && isset( $json['global_styles'] ) && is_array( $json['global_styles'] ) ? $json['global_styles'] : null;
		$tokens = GlobalStyles::css( $draft );

		return new WP_REST_Response(
			array(
				'html' => $out['html'],
				'css'  => self::queued_styles() . GoogleFonts::import( $tokens . $out['css'] . GoogleFonts::inline( $out['html'] ) ) . $tokens . $out['css'],
			),
			200
		);
	}

	/**
	 * `@import` rules for the stylesheets elements queued while rendering
	 * (wee-patch-1299): a page prints them, the canvas only gets this CSS.
	 * The builder's own sheet is already loaded in the canvas.
	 */
	private static function queued_styles(): string {
		$styles  = wp_styles();
		$imports = '';

		foreach ( $styles->queue as $handle ) {
			$item = $styles->registered[ $handle ] ?? null;

			if ( Frontend::HANDLE === $handle || null === $item || ! is_string( $item->src ) || '' === $item->src ) {
				continue;
			}

			$src = preg_match( '#^(https?:)?//#', $item->src ) ? $item->src : site_url( $item->src );
			$src = $item->ver ? add_query_arg( 'ver', rawurlencode( (string) $item->ver ), $src ) : $src;

			$imports .= '@import url("' . esc_url_raw( $src ) . '");';
		}

		return $imports;
	}
}
