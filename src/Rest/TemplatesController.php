<?php
/**
 * REST: the template library (Templates\Library, Templates\Starters).
 *
 * - GET    /wee-builder/v1/templates       -> { templates: [summary], starters: [summary + tree] }
 * - GET    /wee-builder/v1/templates/<id>  -> { template: summary + tree }
 * - POST   /wee-builder/v1/templates       body { title, kind, tree } -> 201 { template }
 * - DELETE /wee-builder/v1/templates/<id>  -> { deleted: true, id }
 *
 * summary = { id, title, kind, date, source ('saved'|'starter'), canDelete,
 * preview (element types) }. Starters are read-only and never stored.
 *
 * Permissions (P5): list, read and create need the templates capability,
 * `edit_pages` by default (editors and administrators), changeable with
 * the `wee_builder_templates_cap` filter; delete needs that capability and
 * `delete_post` on that template. Unknown ids and posts of other types are
 * 404. Trees go through Model\Tree / Model\Sanitizer and get new ids; a
 * `section` keeps its first container. Bodies over 2 MB get 413.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Rest;

use WeeBuilder\Templates\Library;
use WeeBuilder\Templates\Starters;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

final class TemplatesController {

	/**
	 * Route base.
	 */
	public const ROUTE = '/templates';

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
					'callback'            => array( self::class, 'list_items' ),
					'permission_callback' => array( self::class, 'can_use_templates' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( self::class, 'create_item' ),
					'permission_callback' => array( self::class, 'can_use_templates' ),
				),
			)
		);

		register_rest_route(
			DocumentController::NAMESPACE,
			self::ROUTE . '/(?P<id>\d+)',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( self::class, 'get_item' ),
					'permission_callback' => array( self::class, 'can_use_templates' ),
					'args'                => self::id_arg(),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => array( self::class, 'delete_item' ),
					'permission_callback' => array( self::class, 'can_delete' ),
					'args'                => self::id_arg(),
				),
			)
		);
	}

	/**
	 * Default capability for the template library.
	 */
	public const DEFAULT_CAP = 'edit_pages';

	/**
	 * Capability needed to list, read, insert and save templates:
	 * `edit_pages` unless the `wee_builder_templates_cap` filter returns
	 * another non-empty capability name.
	 */
	public static function capability(): string {
		/**
		 * Filters the capability needed to use the template library.
		 *
		 * @param string $cap Default 'edit_pages' (editors and administrators).
		 */
		$cap = apply_filters( 'wee_builder_templates_cap', self::DEFAULT_CAP );

		return is_string( $cap ) && '' !== trim( $cap ) ? trim( $cap ) : self::DEFAULT_CAP;
	}

	/**
	 * Whether the current user may use the template library.
	 */
	public static function can_use(): bool {
		return current_user_can( self::capability() );
	}

	/**
	 * Permission: the templates capability.
	 *
	 * @return true|WP_Error
	 */
	public static function can_use_templates(): bool|WP_Error {
		if ( self::can_use() ) {
			return true;
		}

		return new WP_Error(
			'rest_forbidden',
			__( 'Sorry, you are not allowed to use templates.', 'wee-builder' ),
			array( 'status' => rest_authorization_required_code() )
		);
	}

	/**
	 * Permission: delete_post on an existing template.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return true|WP_Error
	 */
	public static function can_delete( WP_REST_Request $request ): bool|WP_Error {
		$id = (int) $request['id'];

		if ( ! self::can_use() ) {
			return self::can_use_templates();
		}

		if ( null === Library::post( $id ) ) {
			return self::not_found();
		}

		if ( current_user_can( 'delete_post', $id ) ) {
			return true;
		}

		return new WP_Error(
			'rest_forbidden',
			__( 'Sorry, you are not allowed to delete this template.', 'wee-builder' ),
			array( 'status' => rest_authorization_required_code() )
		);
	}

	/**
	 * GET list: saved templates and starters.
	 */
	public static function list_items(): WP_REST_Response {
		return new WP_REST_Response(
			array(
				'templates' => Library::all(),
				'starters'  => Starters::all(),
			),
			200
		);
	}

	/**
	 * GET one saved template with its tree.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function get_item( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$template = Library::get( (int) $request['id'] );

		return null === $template ? self::not_found() : new WP_REST_Response( array( 'template' => $template ), 200 );
	}

	/**
	 * POST: create a template.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function create_item( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		if ( strlen( (string) $request->get_body() ) > DocumentController::MAX_BODY ) {
			return new WP_Error( 'rest_too_large', __( 'The template is too large.', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$json = $request->get_json_params();
		$json = is_array( $json ) ? $json : array();
		$get  = static fn( string $key ): mixed => array_key_exists( $key, $json ) ? $json[ $key ] : $request->get_param( $key );
		$tree = $get( 'tree' );

		if ( ! is_array( $tree ) ) {
			return new WP_Error( 'rest_missing_tree', __( 'The request has no template tree.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$template = Library::create( $get( 'title' ), $get( 'kind' ), $tree );

		return $template instanceof WP_Error ? $template : new WP_REST_Response( array( 'template' => $template ), 201 );
	}

	/**
	 * DELETE: remove a template for good.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function delete_item( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$id = (int) $request['id'];

		if ( ! Library::delete( $id ) ) {
			return new WP_Error( 'rest_cannot_delete', __( 'The template could not be deleted.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		return new WP_REST_Response(
			array(
				'deleted' => true,
				'id'      => $id,
			),
			200
		);
	}

	/**
	 * 404 for an unknown template.
	 */
	private static function not_found(): WP_Error {
		return new WP_Error( 'rest_template_invalid_id', __( 'Invalid template ID.', 'wee-builder' ), array( 'status' => 404 ) );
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
