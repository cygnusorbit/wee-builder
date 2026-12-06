<?php
/**
 * The `wee_template` post type: saved sections and pages of the builder.
 *
 * Not public (no front-end URL, no query var, no rewrite, not searchable),
 * no admin screens and no core REST route: templates are listed, read,
 * created and deleted only through Rest\TemplatesController. Capabilities
 * map like posts (map_meta_cap), so `delete_post` on a template follows the
 * usual author/editor rules.
 *
 * Storage: post_title (name), meta `_wee_data` (the subtree JSON
 * `{version, root: [container, ...]}`, the same format as a page document)
 * and meta `_wee_template_kind` (`section` or `page`).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Templates;

defined( 'ABSPATH' ) || exit;

final class PostType {

	/**
	 * Post type name.
	 */
	public const NAME = 'wee_template';

	/**
	 * Meta key of the template kind.
	 */
	public const META_KIND = '_wee_template_kind';

	/**
	 * Allowed kinds.
	 *
	 * @var string[]
	 */
	public const KINDS = array( 'section', 'page' );

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( did_action( 'init' ) ) {
			self::register();
		} elseif ( false === has_action( 'init', array( self::class, 'register' ) ) ) {
			add_action( 'init', array( self::class, 'register' ) );
		}
	}

	/**
	 * Register the post type (once).
	 */
	public static function register(): void {
		if ( post_type_exists( self::NAME ) ) {
			return;
		}

		register_post_type(
			self::NAME,
			array(
				'labels'              => array(
					'name'          => __( 'Wee-Builder templates', 'wee-builder' ),
					'singular_name' => __( 'Wee-Builder template', 'wee-builder' ),
				),
				'public'              => false,
				'publicly_queryable'  => false,
				'exclude_from_search' => true,
				'show_ui'             => false,
				'show_in_menu'        => false,
				'show_in_nav_menus'   => false,
				'show_in_admin_bar'   => false,
				'show_in_rest'        => false,
				'has_archive'         => false,
				'rewrite'             => false,
				'query_var'           => false,
				'can_export'          => true,
				'delete_with_user'    => false,
				'hierarchical'        => false,
				'supports'            => array( 'title', 'author' ),
				'capability_type'     => 'post',
				'map_meta_cap'        => true,
			)
		);
	}
}
