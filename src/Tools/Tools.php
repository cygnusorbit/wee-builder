<?php
/**
 * Tools screen (Elementor > Tools layout): boot, menu entry and form handlers. Patch 1352.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Tools;

defined( 'ABSPATH' ) || exit;

final class Tools {

	public const SLUG = 'weelloow-tools';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_filter( 'wee_builder_admin_pages', array( self::class, 'shell_pages' ) );
		add_action( 'admin_post_wee_tools_save', array( self::class, 'save' ) );
		add_action( 'admin_post_wee_tools_clear', array( self::class, 'clear' ) );
		add_action( 'admin_post_wee_tools_replace', array( self::class, 'replace' ) );
		DebugBar::hooks();
		SafeMode::hooks();
	}

	/**
	 * @param mixed $pages Screens.
	 * @return mixed
	 */
	public static function shell_pages( $pages ) {
		if ( is_array( $pages ) ) {
			$pages[ self::SLUG ] = array(
				'title'      => __( 'Tools', 'wee-builder' ),
				'capability' => 'manage_options',
				'callback'   => array( Screen::class, 'render' ),
				'group'      => 'primary',
				'order'      => 85,
				'icon'       => 'dashicons-admin-tools',
			);
		}

		return $pages;
	}

	private static function check( string $action ): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( $action );
	}

	/** @param array<string,string|int> $args Query args. */
	private static function back( array $args, string $tab = 'general' ): void {
		wp_safe_redirect( add_query_arg( $args, admin_url( 'admin.php?page=' . self::SLUG . '&tab=' . $tab ) ) );
		exit;
	}

	public static function save(): void {
		self::check( 'wee_tools_save' );

		$bar  = isset( $_POST['debug_bar'] ) && '1' === $_POST['debug_bar']; // phpcs:ignore WordPress.Security.NonceVerification -- checked above.
		$safe = isset( $_POST['safe_mode'] ) && '1' === $_POST['safe_mode']; // phpcs:ignore WordPress.Security.NonceVerification

		update_option( DebugBar::OPTION, $bar ? '1' : '0', true );

		$ok = true;

		if ( $safe ) {
			$ok = SafeMode::enable();
		} else {
			SafeMode::disable();
		}

		self::back( array( 'wee_done' => $ok ? 'saved' : 'safe_failed' ) );
	}

	public static function clear(): void {
		self::check( 'wee_tools_clear' );
		Cache::clear();
		self::back( array( 'wee_done' => 'cleared' ) );
	}

	public static function replace(): void {
		self::check( 'wee_tools_replace' );

		$from = isset( $_POST['from'] ) ? trim( esc_url_raw( wp_unslash( (string) $_POST['from'] ), array( 'http', 'https' ) ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$to   = isset( $_POST['to'] ) ? trim( esc_url_raw( wp_unslash( (string) $_POST['to'] ), array( 'http', 'https' ) ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification

		if ( ! ReplaceUrl::valid( $from, $to ) ) {
			self::back( array( 'wee_done' => 'bad_url' ), 'replace' );
		}

		$count = ReplaceUrl::run( $from, $to );
		Cache::clear();
		self::back(
			array(
				'wee_done'  => 'replaced',
				'wee_count' => $count,
			),
			'replace'
		);
	}
}
