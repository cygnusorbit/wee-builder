<?php
/**
 * Abilities (MCP phase 1): read-only abilities.
 *
 * - wee-builder/list-pages     built pages (id, title, status, url)
 * - wee-builder/get-page       one page's tree
 * - wee-builder/list-elements  element types; one type with its fields
 * - wee-builder/get-tokens     site-wide design tokens
 * - wee-builder/list-templates saved templates
 * - wee-builder/get-template   one template with its tree
 *
 * Nothing here changes data. Page reads also need edit_post on that page.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

use WeeBuilder\Document;
use WeeBuilder\Elements\Registry as Elements;
use WeeBuilder\Style\GlobalStyles;
use WeeBuilder\Support\EditAccess;
use WeeBuilder\Templates\Library;
use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class ReadAbilities {

	/**
	 * Add the definitions to the abilities filter.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	/**
	 * `wee_builder_abilities` callback.
	 *
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs  = is_array( $defs ) ? $defs : array();
		$read  = array(
			'annotations' => array(
				'readonly'    => true,
				'destructive' => false,
				'idempotent'  => true,
			),
		);
		$id    = array(
			'type'                 => 'object',
			'properties'           => array( 'id' => array( 'type' => 'integer', 'minimum' => 1 ) ),
			'required'             => array( 'id' ),
			'additionalProperties' => false,
		);
		$any   = array(
			'type'                 => 'object',
			'additionalProperties' => true,
		);
		$none  = array(
			'type'                 => 'object',
			'additionalProperties' => false,
			'default'              => array(),
		);
		$perm  = array( Registry::class, 'can_use' );

		$defs['wee-builder/list-pages']     = array(
			'label'               => __( 'List Wee-Builder pages', 'wee-builder' ),
			'description'         => __( 'Lists pages and posts built with Wee-Builder: id, title, status, type and URL. Optional search text, status and limit (1 to 50).', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'search' => array( 'type' => 'string' ),
					'status' => array( 'type' => 'string', 'enum' => array( 'any', 'publish', 'draft', 'pending', 'private' ) ),
					'limit'  => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => 50 ),
				),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'list_pages' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);
		$defs['wee-builder/get-page']       = array(
			'label'               => __( 'Get a Wee-Builder page', 'wee-builder' ),
			'description'         => __( 'Returns one page: id, title, status, URL and its element tree (nodes with id, type, content, style, advanced, children).', 'wee-builder' ),
			'input_schema'        => $id,
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'get_page' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);
		$defs['wee-builder/list-elements']  = array(
			'label'               => __( 'List Wee-Builder elements', 'wee-builder' ),
			'description'         => __( 'Lists element types with label, category and allowed children. Pass `type` to get that element\'s settings (fields) and content defaults, so a tree can be built without guessing field names. Pass `query` to search (for example `floating`) and `detail: true` for fields and style groups of every match.', 'wee-builder' ), // wee-patch-426
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'type'     => array( 'type' => 'string' ),
					'category' => array( 'type' => 'string' ),
					'query'    => array( 'type' => 'string', 'maxLength' => 100, 'description' => 'Case-insensitive search over type, label, category and field keys/labels.' ),
					'detail'   => array( 'type' => 'boolean', 'description' => 'Add icon, fields, style_groups and tier to every element.' ),
				),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'list_elements' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);
		$defs['wee-builder/list-style-properties'] = array( // wee-patch-440
			'label'               => __( 'List style properties', 'wee-builder' ),
			'description'         => __( 'Lists what a node `style` object accepts (devices, states, property names with their CSS name, which ones take a {top,right,bottom,left} box) and the effect settings in `advanced.fx` (key, type, range or options). Use it instead of guessing names: for example padding is one box property, there is no paddingTop.', 'wee-builder' ),
			'input_schema'        => $none,
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'list_style_properties' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);
		$defs['wee-builder/get-tokens']     = array(
			'label'               => __( 'Get design tokens', 'wee-builder' ),
			'description'         => __( 'Returns the site-wide design tokens (colours, fonts, sizes) saved in Wee-Builder and the theme\'s own tokens.', 'wee-builder' ),
			'input_schema'        => $none,
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'get_tokens' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);
		$defs['wee-builder/list-templates'] = array(
			'label'               => __( 'List templates', 'wee-builder' ),
			'description'         => __( 'Lists saved templates (id, title, kind, date) without their trees.', 'wee-builder' ),
			'input_schema'        => $none,
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'list_templates' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);
		$defs['wee-builder/get-template']   = array(
			'label'               => __( 'Get a template', 'wee-builder' ),
			'description'         => __( 'Returns one saved template with its element tree.', 'wee-builder' ),
			'input_schema'        => $id,
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'get_template' ),
			'permission_callback' => $perm,
			'meta'                => $read,
		);

		return $defs;
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>
	 */
	public static function list_pages( mixed $input = null ): array {
		$input = is_array( $input ) ? $input : array();
		$limit = isset( $input['limit'] ) ? max( 1, min( 50, (int) $input['limit'] ) ) : 20;
		$args  = array(
			'post_type'        => 'any',
			'post_status'      => isset( $input['status'] ) && 'any' !== $input['status'] ? (string) $input['status'] : 'any',
			'posts_per_page'   => $limit,
			'orderby'          => 'modified',
			'order'            => 'DESC',
			'no_found_rows'    => true,
			'suppress_filters' => true,
			'meta_key'         => Document::META_ENABLED, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
			'meta_value'       => '1', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
		);
		if ( ! empty( $input['search'] ) && is_string( $input['search'] ) ) {
			$args['s'] = $input['search'];
		}

		$pages = array();
		foreach ( get_posts( $args ) as $post ) {
			if ( $post instanceof WP_Post && current_user_can( 'edit_post', $post->ID ) && EditAccess::supports( $post ) ) {
				$pages[] = self::page_summary( $post );
			}
		}

		return array( 'pages' => $pages );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function get_page( mixed $input = null ): array|WP_Error {
		$post = self::editable_post( $input );
		if ( $post instanceof WP_Error ) {
			return $post;
		}

		$converted = Document::legacy( $post->ID );

		return self::page_summary( $post ) + array( 'tree' => null === $converted ? Document::load( $post->ID ) : $converted['tree'] );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function list_style_properties( mixed $input = null ): array {
		$cat   = \WeeBuilder\Style\Compiler::catalog();
		$props = array();
		foreach ( $cat['properties'] as $key => $css ) {
			$props[] = array(
				'key' => (string) $key,
				'css' => (string) $css,
				'box' => in_array( $key, $cat['box'], true ),
			);
		}

		$fx = array();
		foreach ( \WeeBuilder\Model\NodeFeatures::sections() as $section_key => $section ) {
			if ( ! is_array( $section ) || empty( $section['fields'] ) || ! is_array( $section['fields'] ) ) {
				continue;
			}
			foreach ( $section['fields'] as $key => $field ) {
				if ( ! is_array( $field ) ) {
					continue;
				}
				$row = array(
					'key'     => (string) $key,
					'section' => (string) $section_key,
					'type'    => (string) ( $field['type'] ?? 'text' ),
					'label'   => (string) ( $field['label'] ?? $key ),
				);
				foreach ( array( 'min', 'max', 'options' ) as $extra ) {
					if ( isset( $field[ $extra ] ) ) {
						$row[ $extra ] = $field[ $extra ];
					}
				}
				$fx[] = $row;
			}
		}

		return array(
			'devices'    => $cat['devices'],
			'states'     => $cat['states'],
			'box_sides'  => $cat['sides'],
			'properties' => $props,
			'fx'         => $fx,
			'notes'      => array(
				'A node style is { desktop|tablet|mobile|hover|focus|active: { property: value } }.',
				'Box properties (padding, margin) take { top, right, bottom, left }; there is no paddingTop.',
				'Effects go in node.advanced.fx, for example { scrollSlide: 40 }. Values outside the range or options are dropped with a warning by create-page, save-page and save-template.',
			),
		);
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function list_elements( mixed $input = null ): array|WP_Error {
		$input    = is_array( $input ) ? $input : array();
		$registry = Elements::instance();

		if ( ! empty( $input['type'] ) && is_string( $input['type'] ) ) {
			$element = $registry->get( $input['type'] );
			if ( null === $element ) {
				return new WP_Error( 'wee_builder_unknown_element', __( 'Unknown element type.', 'wee-builder' ), array( 'status' => 404 ) );
			}

			return array( 'elements' => array( self::element_summary( $element ) + array(
				'fields'   => $element->field_schema(),
				'defaults' => $element->content_defaults(),
			) ) );
		}

		$out = array();
		foreach ( $registry->all() as $element ) {
			if ( ! empty( $input['category'] ) && $element->category() !== $input['category'] ) {
				continue;
			}
			if ( ! empty( $input['query'] ) && is_string( $input['query'] ) && ! self::matches( $element, $input['query'] ) ) {
				continue;
			}
			$out[] = self::element_summary( $element, ! empty( $input['detail'] ) );
		}

		return array( 'elements' => $out );
	}

	/**
	 * @return array<string,mixed>
	 */
	public static function get_tokens(): array {
		return array(
			'tokens' => GlobalStyles::get(),
			'theme'  => GlobalStyles::theme(),
		);
	}

	/**
	 * @return array<string,mixed>
	 */
	public static function list_templates(): array {
		return array( 'templates' => Library::all() );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function get_template( mixed $input = null ): array|WP_Error {
		$id       = is_array( $input ) && isset( $input['id'] ) ? (int) $input['id'] : 0;
		$template = Library::get( $id );

		return null === $template ? new WP_Error( 'wee_builder_not_found', __( 'Template not found.', 'wee-builder' ), array( 'status' => 404 ) ) : array( 'template' => $template );
	}

	/**
	 * The post for an `id` input when this user may edit it.
	 *
	 * @param mixed $input Input.
	 */
	private static function editable_post( mixed $input ): WP_Post|WP_Error {
		$id   = is_array( $input ) && isset( $input['id'] ) ? (int) $input['id'] : 0;
		$post = $id > 0 ? get_post( $id ) : null;

		if ( ! $post instanceof WP_Post || ! EditAccess::supports( $post ) ) {
			return new WP_Error( 'wee_builder_not_found', __( 'Page not found, or it cannot be edited with Wee-Builder.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		if ( ! current_user_can( 'edit_post', $post->ID ) ) {
			return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to edit this page.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		return $post;
	}

	/**
	 * @return array<string,mixed>
	 */
	private static function page_summary( WP_Post $post ): array {
		return array(
			'id'     => $post->ID,
			'title'  => get_the_title( $post ),
			'status' => $post->post_status,
			'type'   => $post->post_type,
			'url'    => 'publish' === $post->post_status ? (string) get_permalink( $post ) : (string) get_preview_post_link( $post ),
		);
	}

	/**
	 * @return array<string,mixed>
	 */
	private static function element_summary( \WeeBuilder\Elements\Element $element, bool $detail = false ): array {
		$out = array(
			'type'             => $element->type(),
			'label'            => $element->label(),
			'category'         => $element->category(),
			'allowed_children' => $element->allowed_children(),
		);

		if ( $detail ) {
			$out['icon']         = $element->icon();
			$out['tier']         = 0 === strpos( get_class( $element ), 'WeeBuilder\\' ) ? 'core' : 'pro';
			$out['fields']       = $element->field_schema();
			$out['style_groups'] = $element->style_groups();
		}

		return $out;
	}

	/**
	 * Case-insensitive match over type, label, category and field keys/labels.
	 */
	private static function matches( \WeeBuilder\Elements\Element $element, string $query ): bool {
		$q = strtolower( trim( $query ) );
		if ( '' === $q ) {
			return true;
		}

		$hay = array( $element->type(), $element->label(), $element->category() );
		foreach ( $element->field_schema() as $field ) {
			foreach ( array( 'key', 'label' ) as $k ) {
				if ( isset( $field[ $k ] ) && is_string( $field[ $k ] ) ) {
					$hay[] = $field[ $k ];
				}
			}
		}

		foreach ( $hay as $h ) {
			if ( false !== strpos( strtolower( $h ), $q ) ) {
				return true;
			}
		}

		return false;
	}
}
