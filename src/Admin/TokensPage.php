<?php
/**
 * The old "Design Tokens" screen. Colours, dark values, font stacks, typography
 * sets and sizes are now set in WeellooW > Options (Colors and Typography), so
 * this only sends old links and bookmarks there.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

defined( 'ABSPATH' ) || exit;

final class TokensPage {

	public const SLUG = 'weelloow-tokens';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		// A hidden screen keeps the old address valid; its load hook sends visitors on.
		add_action( 'admin_menu', array( self::class, 'register' ) );
	}

	public static function register(): void {
		$hook = add_submenu_page( '', __( 'Design Tokens', 'wee-builder' ), '', 'manage_options', self::SLUG, '__return_null' );

		if ( is_string( $hook ) ) {
			add_action( 'load-' . $hook, array( self::class, 'redirect' ) );
		}
	}

	/**
	 * Where the tokens are edited now.
	 */
	public static function url( string $notice = '' ): string {
		// Without the WeellooW theme there is no Options screen: go to the dashboard.
		$url = admin_url( Shell::theme_active() ? 'admin.php?page=weelloow-options&section=colors' : 'admin.php?page=' . Shell::SLUG );

		return '' === $notice ? $url : add_query_arg( 'wee_notice', $notice, $url );
	}

	public static function redirect(): void {
		if ( ! isset( $_GET['page'] ) || self::SLUG !== $_GET['page'] ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}

		wp_safe_redirect( self::url() );
		exit;
	}
}
