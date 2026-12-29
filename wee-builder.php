<?php
/**
 * Plugin Name:       Wee-Builder
 * Description:       A free visual page builder for WordPress, part of the WeellooW family.
 * Version:           1.0.17
 * Requires at least: 7.0
 * Requires PHP:      8.1
 * Author:            1HotDesigns
 * Author URI:        https://1hotdesigns.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       wee-builder
 *
 * NOTE: this file must stay parseable on PHP 7.4 so the version guard can
 * run on old sites without a fatal error. Do not use PHP 8-only syntax here.
 *
 * @package WeeBuilder
 */

defined( 'ABSPATH' ) || exit;

define( 'WEE_BUILDER_VERSION', '1.0.17' );
define( 'WEE_BUILDER_FILE', __FILE__ );
define( 'WEE_BUILDER_PATH', plugin_dir_path( __FILE__ ) );

spl_autoload_register(
	function ( $class_name ) {
		$prefix = 'WeeBuilder\\';
		if ( strpos( $class_name, $prefix ) !== 0 ) {
			return;
		}
		$relative = substr( $class_name, strlen( $prefix ) );
		$file     = WEE_BUILDER_PATH . 'src/' . str_replace( '\\', '/', $relative ) . '.php';
		if ( is_readable( $file ) ) {
			require $file;
		}
	}
);

// Public API functions (PHP 8.1 syntax, so only on supported PHP versions).
if ( version_compare( PHP_VERSION, \WeeBuilder\Requirements::MIN_PHP, '>=' ) ) {
	require_once WEE_BUILDER_PATH . 'src/functions.php';
}

/**
 * Entry point on plugins_loaded.
 *
 * On PHP older than the minimum, src/ classes (PHP 8.1 syntax) are never
 * autoloaded, except Requirements which is PHP 7.4 parseable.
 *
 * @return void
 */
function wee_builder_bootstrap() {
	global $wp_version;

	if ( version_compare( PHP_VERSION, \WeeBuilder\Requirements::MIN_PHP, '<' ) ) {
		$errors = \WeeBuilder\Requirements::check( PHP_VERSION, (string) $wp_version );
		add_action(
			'admin_notices',
			function () use ( $errors ) {
				echo '<div class="notice notice-error"><p><strong>Wee-Builder</strong></p><ul>';
				foreach ( $errors as $error ) {
					echo '<li>' . esc_html( $error ) . '</li>';
				}
				echo '</ul></div>';
			}
		);
		return;
	}

	\WeeBuilder\Plugin::maybe_boot( PHP_VERSION, (string) $wp_version );
}
add_action( 'plugins_loaded', 'wee_builder_bootstrap' );
