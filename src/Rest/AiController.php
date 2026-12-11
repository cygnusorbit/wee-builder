<?php
/**
 * REST: POST /wee-builder/v1/ai/improve  body { text } -> { text }.
 * Needs `edit_posts` (the editor's own capability) and the REST nonce.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Ai\Improver;
use WP_REST_Request;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class AiController {

	public static function register_routes(): void {
		register_rest_route(
			DocumentController::NAMESPACE,
			'/ai/improve',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( self::class, 'improve' ),
				'permission_callback' => static fn(): bool => current_user_can( 'edit_posts' ),
				'args'                => array(
					'text' => array(
						'type'     => 'string',
						'required' => true,
					),
				),
			)
		);
	}

	/**
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function improve( WP_REST_Request $request ) {
		$result = Improver::improve( (string) $request->get_param( 'text' ) );

		return is_wp_error( $result ) ? $result : rest_ensure_response( array( 'text' => $result ) );
	}
}
