<?php
/**
 * Safe Mode: the editor loads without other plugins or the theme, in this browser only. Patch 1352.
 *
 * A small must-use plugin does the switching, because plugins load before anything else can act.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Tools;

defined( 'ABSPATH' ) || exit;

final class SafeMode {

	public const OPTION = 'wee_builder_safe_mode';

	public const COOKIE = 'wee_safe_mode';

	public static function hooks(): void {
		add_action( 'wee_builder_editor_assets', array( self::class, 'badge' ) );
	}

	private static function file(): string {
		return rtrim( WPMU_PLUGIN_DIR, '/' ) . '/wee-safe-mode.php';
	}

	/** On for this browser. */
	public static function is_on(): bool {
		$hash = (string) get_option( self::OPTION, '' );
		$raw  = isset( $_COOKIE[ self::COOKIE ] ) ? (string) wp_unslash( $_COOKIE[ self::COOKIE ] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput

		return '' !== $hash && '' !== $raw && hash_equals( $hash, hash( 'sha256', $raw ) ) && is_readable( self::file() );
	}

	public static function enable(): bool {
		if ( self::is_on() ) {
			return true;
		}

		if ( ! wp_mkdir_p( WPMU_PLUGIN_DIR ) || false === @file_put_contents( self::file(), self::loader() ) ) { // phpcs:ignore
			return false;
		}

		$token = wp_generate_password( 40, false );
		update_option( self::OPTION, hash( 'sha256', $token ), true );
		setcookie( self::COOKIE, $token, self::cookie( time() + DAY_IN_SECONDS ) );

		return true;
	}

	public static function disable(): void {
		delete_option( self::OPTION );
		setcookie( self::COOKIE, '', self::cookie( time() - DAY_IN_SECONDS ) );

		if ( is_file( self::file() ) ) {
			wp_delete_file( self::file() );
		}
	}

	/** @return array<string,mixed> */
	private static function cookie( int $expires ): array {
		return array(
			'expires'  => $expires,
			'path'     => '/',
			'secure'   => is_ssl(),
			'httponly' => true,
			'samesite' => 'Lax',
		);
	}

	public static function badge(): void {
		if ( self::is_on() && wp_style_is( 'wee-builder-editor', 'enqueued' ) ) {
			wp_add_inline_style( 'wee-builder-editor', 'body:after{content:"Safe Mode";position:fixed;left:50%;bottom:8px;-webkit-transform:translateX(-50%);transform:translateX(-50%);z-index:999999;background:#b45309;color:#fff;font:600 12px/1 sans-serif;padding:7px 12px;border-radius:20px;pointer-events:none}' );
		}
	}

	private static function loader(): string {
		return <<<'PHP'
<?php
/**
 * Plugin Name: WeellooW Safe Mode
 * Description: Made by WeellooW Tools. Turn Safe Mode off there to remove this file.
 */

defined( 'ABSPATH' ) || exit;

( static function () {
	$hash = (string) get_option( 'wee_builder_safe_mode', '' );
	$raw  = isset( $_COOKIE['wee_safe_mode'] ) ? (string) $_COOKIE['wee_safe_mode'] : '';

	if ( '' === $hash || '' === $raw || ! hash_equals( $hash, hash( 'sha256', stripslashes( $raw ) ) ) ) {
		return;
	}

	// Editor requests only: the editor screen, its canvas and its saves.
	$uri    = isset( $_SERVER['REQUEST_URI'] ) ? urldecode( (string) $_SERVER['REQUEST_URI'] ) : '';
	$editor = ( isset( $_GET['page'] ) && 'wee-editor' === $_GET['page'] ) || isset( $_GET['wee-canvas'] ) || false !== strpos( $uri, '/wee-builder/' );

	if ( ! $editor ) {
		return;
	}

	add_filter(
		'option_active_plugins',
		static function ( $plugins ) {
			return array_values(
				array_filter(
					(array) $plugins,
					static function ( $p ) {
						return 1 === preg_match( '#^wee-(builder|builder-pro|core|white-label)[^/]*/#', (string) $p );
					}
				)
			);
		}
	);

	// The WordPress default theme stands in for the active one, when it is installed.
	foreach ( array( 'twentytwentyfive', 'twentytwentyfour', 'twentytwentythree' ) as $theme ) {
		if ( is_file( WP_CONTENT_DIR . '/themes/' . $theme . '/style.css' ) ) {
			$use = static function () use ( $theme ) {
				return $theme;
			};
			add_filter( 'pre_option_template', $use );
			add_filter( 'pre_option_stylesheet', $use );
			break;
		}
	}
} )();

PHP;
	}
}
