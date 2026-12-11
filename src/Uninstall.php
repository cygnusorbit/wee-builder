<?php
/**
 * Clean-up when the plugin is deleted (uninstall.php calls run()).
 *
 * Removes what only Wee-Builder uses: the global styles option and every
 * saved template (`wee_template` posts with their meta). Pages and posts
 * built with Wee-Builder are left exactly as they are: their post_content
 * already holds the rendered HTML, so the text stays visible. On multisite
 * every site is cleaned.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

defined( 'ABSPATH' ) || exit;

final class Uninstall {

	/**
	 * Options removed on uninstall.
	 *
	 * @var string[]
	 */
	public const OPTIONS = array( 'wee_builder_global_styles', 'wee_builder_global_styles_prev', 'wee_builder_global_styles_next', 'wee_builder_ai_key', 'wee_builder_ai_model' );

	/**
	 * Post type whose posts are removed.
	 */
	public const TEMPLATE_TYPE = 'wee_template';

	/**
	 * Clean every site (one on a single site install).
	 */
	public static function run(): void {
		if ( ! is_multisite() ) {
			self::site();
			return;
		}

		foreach ( get_sites(
			array(
				'fields' => 'ids',
				'number' => 0,
			)
		) as $blog_id ) {
			switch_to_blog( (int) $blog_id );
			self::site();
			restore_current_blog();
		}
	}

	/**
	 * Clean the current site.
	 */
	public static function site(): void {
		global $wpdb;

		foreach ( self::OPTIONS as $option ) {
			delete_option( $option );
		}

		// The post type is not registered while uninstalling: query by name.
		$ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type = %s", self::TEMPLATE_TYPE ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery

		foreach ( $ids as $id ) {
			wp_delete_post( (int) $id, true );
		}
	}
}
