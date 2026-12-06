<?php
/**
 * POST /wee-builder/v1/document-settings/<id>: save the add-on settings of a
 * document (see Admin\DocumentSettings). Same permission rule as the
 * document route.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Admin\DocumentSettings;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class DocumentSettingsController {

	/**
	 * `rest_api_init`: register the route.
	 */
	public static function register_routes(): void {
		register_rest_route(
			DocumentController::NAMESPACE,
			'/document-settings/(?P<id>\d+)',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( self::class, 'save' ),
				'permission_callback' => array( DocumentController::class, 'permission' ),
				'args'                => array(
					'id'     => array(
						'type'     => 'integer',
						'required' => true,
					),
					'values' => array(
						'type'     => 'object',
						'required' => true,
					),
				),
			)
		);
	}

	/**
	 * Save and return the refreshed settings.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public static function save( WP_REST_Request $request ): WP_REST_Response {
		$post = get_post( (int) $request['id'] );

		if ( ! $post ) {
			return new WP_REST_Response( array( 'message' => 'Invalid post ID.' ), 404 );
		}

		$values = $request['values'];

		return new WP_REST_Response( array( 'settings' => DocumentSettings::save( $post, is_array( $values ) ? $values : array() ) ) );
	}
}
