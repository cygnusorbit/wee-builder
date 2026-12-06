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

		// Core elements register on the shared hook (Pro and third parties use it too).
		if ( false === has_action( 'wee_builder_register_elements', array( Elements\Registry::class, 'register_core' ) ) ) {
			add_action( 'wee_builder_register_elements', array( Elements\Registry::class, 'register_core' ), 5 );
		}

		Frontend::hooks();

		if ( false === has_action( 'rest_api_init', array( Rest\DocumentController::class, 'register_routes' ) ) ) {
			add_action( 'rest_api_init', array( Rest\DocumentController::class, 'register_routes' ) );
		}

		if ( false === has_action( 'rest_api_init', array( Rest\DocumentSettingsController::class, 'register_routes' ) ) ) {
			add_action( 'rest_api_init', array( Rest\DocumentSettingsController::class, 'register_routes' ) );
		}

		if ( false === has_action( 'rest_api_init', array( Rest\RenderController::class, 'register_routes' ) ) ) {
			add_action( 'rest_api_init', array( Rest\RenderController::class, 'register_routes' ) );
		}

		// P4a: site-wide global styles.
		if ( false === has_action( 'rest_api_init', array( Rest\GlobalStylesController::class, 'register_routes' ) ) ) {
			add_action( 'rest_api_init', array( Rest\GlobalStylesController::class, 'register_routes' ) );
		}

		// P4b: template library (post type + REST).
		Templates\PostType::hooks();
		if ( false === has_action( 'rest_api_init', array( Rest\TemplatesController::class, 'register_routes' ) ) ) {
			add_action( 'rest_api_init', array( Rest\TemplatesController::class, 'register_routes' ) );
		}

		// Editor host (P2b): canvas page, admin editor page, entry links.
		Canvas\CanvasPage::hooks();
		Admin\EditorPage::hooks();
		Admin\Entry::hooks();
		// P3: post lock refresh route.
		Admin\PostLock::hooks();

		/**
		 * Fires once when Wee-Builder Core has booted.
		 */
		do_action( 'wee_builder_loaded' );
	}
}
