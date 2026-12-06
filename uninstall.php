<?php
/**
 * Runs when Wee-Builder is deleted from the Plugins screen.
 *
 * Removes the global styles option and the saved templates
 * (WeeBuilder\Uninstall). Pages built with Wee-Builder are not touched.
 *
 * NOTE: keep this file PHP 7.4 parseable (like wee-builder.php).
 *
 * @package WeeBuilder
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) || ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( version_compare( PHP_VERSION, '8.1', '<' ) ) {
	return;
}

require_once __DIR__ . '/src/Uninstall.php';

\WeeBuilder\Uninstall::run();
