<?php
/**
 * PHPUnit bootstrap for Wee-Builder.
 *
 * @package WeeBuilder
 */

$wee_builder_tests_dir = getenv( 'WP_TESTS_DIR' );

if ( ! $wee_builder_tests_dir ) {
	$wee_builder_tests_dir = '/wordpress-phpunit';
}

if ( ! file_exists( $wee_builder_tests_dir . '/includes/functions.php' ) ) {
	echo "Could not find {$wee_builder_tests_dir}/includes/functions.php. Set WP_TESTS_DIR.\n"; // phpcs:ignore WordPress.Security.EscapeOutput
	exit( 1 );
}

$wee_builder_polyfills = dirname( __DIR__ ) . '/vendor/yoast/phpunit-polyfills';
if ( is_dir( $wee_builder_polyfills ) && ! getenv( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH' ) ) {
	putenv( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH=' . $wee_builder_polyfills );
}

require_once $wee_builder_tests_dir . '/includes/functions.php';
require_once __DIR__ . '/Support/Html.php';

tests_add_filter(
	'muplugins_loaded',
	static function () {
		require dirname( __DIR__ ) . '/wee-builder.php';
	}
);

require $wee_builder_tests_dir . '/includes/bootstrap.php';
