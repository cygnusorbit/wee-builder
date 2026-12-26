<?php
/**
 * REST: "Save as default" for an element type (site-wide).
 *
 * - POST /wee-builder/v1/element-defaults  body { type, data: { content, style, advanced } }
 *   -> { saved: true, type, data }
 *
 * The saved snapshot becomes the starting values of every new element of that
 * type (the editor reads it from the config: elements[].savedDefault). It is
 * stored in one option, keyed by element type. Permission: `edit_theme_options`,
 * like the global styles. The element's CSS ID is never stored (it must stay unique).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Elements\Registry;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class ElementDefaultsController {

	public const ROUTE = '/element-defaults';

	public const OPTION = 'wee_builder_element_defaults';

	/**
	 * Largest accepted snapshot (bytes of JSON).
	 */
	public const MAX_BYTES = 65536;

	/**
	 * `rest_api_init`: register the route.
	 */
	public static function register_routes(): void {
		register_rest_route(
			DocumentController::NAMESPACE,
			self::ROUTE,
			array(
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'write' ),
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
			__( 'Sorry, you are not allowed to save element defaults.', 'wee-builder' ),
			array( 'status' => rest_authorization_required_code() )
		);
	}

	/**
	 * Every saved default, keyed by element type.
	 *
	 * @return array<string,array<string,mixed>>
	 */
	public static function all(): array {
		$all = get_option( self::OPTION, array() );

		return is_array( $all ) ? $all : array();
	}

	/**
	 * The saved default of one element type, or null.
	 *
	 * @param string $type Element type.
	 * @return array<string,mixed>|null
	 */
	public static function get( string $type ): ?array {
		$all = self::all();

		return isset( $all[ $type ] ) && is_array( $all[ $type ] ) ? $all[ $type ] : null;
	}

	/**
	 * Keep only content, style and advanced (plain JSON); drop the CSS ID.
	 *
	 * @param mixed $data Raw body value.
	 * @return array<string,array<mixed>>|null Null when it is not an object.
	 */
	public static function clean( $data ): ?array {
		if ( ! is_array( $data ) ) {
			return null;
		}

		$out = array();

		foreach ( array( 'content', 'style', 'advanced' ) as $part ) {
			$value = isset( $data[ $part ] ) && is_array( $data[ $part ] ) ? $data[ $part ] : array();
			$json  = wp_json_encode( $value );
			$plain = is_string( $json ) ? json_decode( $json, true ) : null;

			$out[ $part ] = is_array( $plain ) ? $plain : array();
		}

		unset( $out['advanced']['cssId'], $out['advanced']['railShow'], $out['advanced']['railLabel'] );

		return $out;
	}

	/**
	 * POST: store the snapshot of one element type.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function write( WP_REST_Request $request ) {
		$type = $request->get_param( 'type' );

		if ( ! is_string( $type ) || ! Registry::instance()->has( $type ) ) {
			return new WP_Error( 'wee_bad_type', __( 'Unknown element type.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$data = self::clean( $request->get_param( 'data' ) );

		if ( null === $data ) {
			return new WP_Error( 'wee_bad_data', __( 'The settings to save are missing.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$json = wp_json_encode( $data );

		if ( ! is_string( $json ) || strlen( $json ) > self::MAX_BYTES ) {
			return new WP_Error( 'wee_too_large', __( 'These settings are too large to save as a default.', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$all          = self::all();
		$all[ $type ] = $data;
		update_option( self::OPTION, $all, false );

		return new WP_REST_Response(
			array(
				'saved' => true,
				'type'  => $type,
				'data'  => $data,
			)
		);
	}
}
