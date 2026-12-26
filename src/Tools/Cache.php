<?php
/**
 * Clear generated files and cached data. Patch 1352.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Tools;

defined( 'ABSPATH' ) || exit;

final class Cache {

	public static function clear(): void {
		global $wpdb;

		// Wee Core's own reset: compiled styles, scripts and fonts.
		if ( is_callable( array( '\WeeCore\Options\Parity\Perf', 'reset' ) ) ) {
			\WeeCore\Options\Parity\Perf::reset();
		}

		// Cached remote data only (never logins or tokens).
		$names = $wpdb->get_col( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE '\_transient\_weelloow\_gfcss\_%'" ); // phpcs:ignore WordPress.DB

		foreach ( $names as $name ) {
			delete_transient( substr( (string) $name, strlen( '_transient_' ) ) );
		}

		foreach ( array( 'weelloow_ig_media', 'weelloow_hubspot_props', 'weelloow_mailchimp_lists' ) as $key ) {
			delete_transient( $key );
		}

		wp_cache_flush();
		do_action( 'wee_builder_clear_cache' );
	}
}
