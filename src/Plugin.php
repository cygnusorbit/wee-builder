<?php
/**
 * Plugin bootstrap.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

defined( 'ABSPATH' ) || exit;

final class Plugin {

	private static bool $booted = false;

	/**
	 * Boot only when requirements are met; otherwise show an admin notice.
	 */
	public static function maybe_boot( string $php_version, string $wp_version ): bool {
		$errors = Requirements::check( $php_version, $wp_version );

		if ( array() !== $errors ) {
			add_action(
				'admin_notices',
				static function () use ( $errors ): void {
					echo '<div class="notice notice-error"><p><strong>Wee-Builder</strong></p><ul>';
					foreach ( $errors as $error ) {
						echo '<li>' . esc_html( $error ) . '</li>';
					}
					echo '</ul></div>';
				}
			);
			return false;
		}

		self::boot();
		return true;
	}

	/**
	 * Idempotent boot; fires wee_builder_loaded exactly once.
	 */
	public static function boot(): void {
		if ( self::$booted ) {
			return;
		}
		self::$booted = true;

		Blocks\Registry::hooks();
		Style\BlockStyles::hooks();

		/**
		 * Fires once when Wee-Builder Core has booted.
		 */
		do_action( 'wee_builder_loaded' );
	}
}
