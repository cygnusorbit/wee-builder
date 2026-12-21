<?php
/**
 * Abilities (MCP phase 0): registers Wee-Builder abilities with the core
 * Abilities API so an MCP client (via the MCP adapter) can discover them.
 *
 * Modular: each later phase adds its own definitions through the
 * `wee_builder_abilities` filter; this class only owns the category, the
 * registration loop and the shared permission rule. Does nothing on a
 * WordPress without the Abilities API.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

defined( 'ABSPATH' ) || exit;

final class Registry {

	public const CATEGORY = 'wee-builder';

	/**
	 * Hook into the Abilities API init actions.
	 */
	public static function hooks(): void {
		if ( false === has_action( 'wp_abilities_api_categories_init', array( self::class, 'register_category' ) ) ) {
			add_action( 'wp_abilities_api_categories_init', array( self::class, 'register_category' ) );
		}
		if ( false === has_action( 'wp_abilities_api_init', array( self::class, 'register_abilities' ) ) ) {
			add_action( 'wp_abilities_api_init', array( self::class, 'register_abilities' ) );
		}
	}

	/**
	 * Register the Wee-Builder category.
	 */
	public static function register_category(): void {
		if ( ! function_exists( 'wp_register_ability_category' ) ) {
			return;
		}
		wp_register_ability_category(
			self::CATEGORY,
			array(
				'label'       => __( 'Wee-Builder', 'wee-builder' ),
				'description' => __( 'Build and manage pages, templates and styles with Wee-Builder.', 'wee-builder' ),
			)
		);
	}

	/**
	 * Register every ability from definitions().
	 */
	public static function register_abilities(): void {
		if ( ! function_exists( 'wp_register_ability' ) || ! Guard::enabled() ) {
			return;
		}
		foreach ( self::definitions() as $name => $args ) {
			if ( ! is_string( $name ) || 0 !== strpos( $name, 'wee-builder/' ) || ! is_array( $args ) ) {
				continue;
			}
			$args['category'] = self::CATEGORY;
			// Visible to REST and to the MCP adapter; permissions still apply.
			$args['meta'] = array_replace_recursive(
				array(
					'show_in_rest' => true,
					'mcp'          => array( 'public' => true ),
				),
				isset( $args['meta'] ) && is_array( $args['meta'] ) ? $args['meta'] : array()
			);
			wp_register_ability( $name, $args );
		}
	}

	/**
	 * Ability definitions, name => wp_register_ability() args.
	 *
	 * @return array<string,array<string,mixed>>
	 */
	public static function definitions(): array {
		$defs = array(
			'wee-builder/get-info' => array(
				'label'               => __( 'Get Wee-Builder info', 'wee-builder' ),
				'description'         => __( 'Read-only summary: Wee-Builder version, registered element types, and how many pages and templates exist.', 'wee-builder' ),
				'input_schema'        => array(
					'type'                 => 'object',
					'additionalProperties' => false,
					'default'              => array(),
				),
				'output_schema'       => array(
					'type'       => 'object',
					'properties' => array(
						'version'   => array( 'type' => 'string' ),
						'pro'       => array( 'type' => 'boolean' ),
						'elements'  => array(
							'type'  => 'array',
							'items' => array( 'type' => 'string' ),
						),
						'pages'     => array( 'type' => 'integer' ),
						'templates' => array( 'type' => 'integer' ),
					),
					'required'   => array( 'version', 'elements', 'pages', 'templates' ),
				),
				'execute_callback'    => array( self::class, 'get_info' ),
				'permission_callback' => array( self::class, 'can_use' ),
				'meta'                => array(
					'annotations' => array(
						'readonly'    => true,
						'destructive' => false,
						'idempotent'  => true,
					),
				),
			),
		);

		/**
		 * Add Wee-Builder abilities. Names must start with `wee-builder/`.
		 *
		 * @param array<string,array<string,mixed>> $defs Definitions.
		 */
		$filtered = apply_filters( 'wee_builder_abilities', $defs );

		return is_array( $filtered ) ? $filtered : $defs;
	}

	/**
	 * Shared permission rule: the same capability as the template library.
	 */
	public static function can_use(): bool {
		$cap = apply_filters( 'wee_builder_templates_cap', 'edit_pages' );

		return current_user_can( is_string( $cap ) && '' !== $cap ? $cap : 'edit_pages' );
	}

	/**
	 * `wee-builder/get-info`.
	 *
	 * @return array<string,mixed>
	 */
	public static function get_info(): array {
		$built = new \WP_Query(
			array(
				'post_type'      => 'any',
				'post_status'    => 'any',
				'posts_per_page' => 1,
				'fields'         => 'ids',
				'no_found_rows'  => false,
				'meta_key'       => \WeeBuilder\Document::META_ENABLED, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
				'meta_value'     => '1', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
			)
		);
		$tpl   = wp_count_posts( \WeeBuilder\Templates\PostType::NAME );

		return array(
			'version'   => defined( 'WEE_BUILDER_VERSION' ) ? (string) WEE_BUILDER_VERSION : '',
			'pro'       => defined( 'WEE_BUILDER_PRO_VERSION' ),
			'elements'  => array_values( \WeeBuilder\Elements\Registry::instance()->types() ),
			'pages'     => (int) $built->found_posts,
			'templates' => (int) ( $tpl->publish ?? 0 ) + (int) ( $tpl->draft ?? 0 ),
		);
	}
}
