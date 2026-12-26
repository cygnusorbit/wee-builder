<?php
/**
 * Markup of the Tools screen. Patch 1352.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Tools;

defined( 'ABSPATH' ) || exit;

final class Screen {

	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to access this page.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		$tab  = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( (string) $_GET['tab'] ) ) : 'general'; // phpcs:ignore WordPress.Security.NonceVerification
		$tabs = array(
			'general'     => __( 'General', 'wee-builder' ),
			'replace'     => __( 'Replace URL', 'wee-builder' ),
			'maintenance' => __( 'Maintenance Mode', 'wee-builder' ),
		);
		$tab  = isset( $tabs[ $tab ] ) ? $tab : 'general';

		echo '<div class="wrap wee-adm-wrap wee-tools"><h1>' . esc_html__( 'Tools', 'wee-builder' ) . '</h1>';
		echo '<style>.wee-tools .wee-adm-card{padding:20px 24px;margin:0 0 16px}.wee-tools h2.wee-tools-h{margin:0 0 10px!important;padding:0!important;background:none!important;font-size:15px}.wee-tools .description{display:block;margin:8px 0 0;max-width:640px}.wee-tools-row{display:flex;align-items:center;gap:12px}.wee-tools-sw{position:relative;width:40px;height:22px;border:0;border-radius:11px;background:#8c8f94;cursor:pointer;padding:0;flex:none}.wee-tools-sw[aria-checked=true]{background:#2271b1}.wee-tools-sw span{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;-webkit-transition:-webkit-transform .15s;transition:transform .15s}.wee-tools-sw[aria-checked=true] span{-webkit-transform:translateX(18px);transform:translateX(18px)}.wee-tools input[type=url]{width:100%;max-width:520px;display:block;margin:0 0 10px}</style>';
		self::notice();

		echo '<h2 class="nav-tab-wrapper">';
		foreach ( $tabs as $key => $label ) {
			echo '<a class="nav-tab' . ( $key === $tab ? ' nav-tab-active' : '' ) . '" href="' . esc_url( admin_url( 'admin.php?page=' . Tools::SLUG . '&tab=' . $key ) ) . '">' . esc_html( $label ) . '</a>';
		}
		echo '</h2><br>';

		if ( 'replace' === $tab ) {
			self::replace_tab();
		} elseif ( 'maintenance' === $tab ) {
			self::maintenance_tab();
		} else {
			self::general_tab();
		}

		echo '</div>';
	}

	private static function notice(): void {
		$done = isset( $_GET['wee_done'] ) ? sanitize_key( wp_unslash( (string) $_GET['wee_done'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$n    = isset( $_GET['wee_count'] ) ? absint( $_GET['wee_count'] ) : 0; // phpcs:ignore WordPress.Security.NonceVerification
		$map  = array(
			'saved'       => array( 'success', __( 'Saved.', 'wee-builder' ) ),
			'cleared'     => array( 'success', __( 'Files and data cleared.', 'wee-builder' ) ),
			/* translators: %d: number of places. */
			'replaced'    => array( 'success', sprintf( __( 'URL replaced in %d places.', 'wee-builder' ), $n ) ),
			'bad_url'     => array( 'error', __( 'Enter two different addresses that start with http:// or https://.', 'wee-builder' ) ),
			'safe_failed' => array( 'error', __( 'Safe Mode could not be turned on: the mu-plugins folder is not writable.', 'wee-builder' ) ),
		);

		if ( isset( $map[ $done ] ) ) {
			echo '<div class="notice notice-' . esc_attr( $map[ $done ][0] ) . ' is-dismissible"><p>' . esc_html( $map[ $done ][1] ) . '</p></div>';
		}
	}

	private static function form( string $action ): void {
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( $action ) . '">';
		wp_nonce_field( $action );
	}

	private static function toggle( string $name, string $title, bool $on, string $help ): void {
		$id = 'wee-tools-' . $name;

		echo '<h2 class="wee-tools-h">' . esc_html( $title ) . '</h2><input type="hidden" name="' . esc_attr( $name ) . '" id="' . esc_attr( $id ) . '" value="' . ( $on ? '1' : '0' ) . '">';
		echo '<div class="wee-tools-row"><button type="button" class="wee-tools-sw" role="switch" aria-checked="' . ( $on ? 'true' : 'false' ) . '" aria-label="' . esc_attr( $title ) . '" onclick="var o=this.getAttribute(\'aria-checked\')!==\'true\';this.setAttribute(\'aria-checked\',o?\'true\':\'false\');document.getElementById(\'' . esc_js( $id ) . '\').value=o?\'1\':\'0\'"><span></span></button></div>';
		echo '<span class="description">' . esc_html( $help ) . '</span>';
	}

	private static function general_tab(): void {
		echo '<section class="wee-adm-card">';
		self::form( 'wee_tools_clear' );
		echo '<h2 class="wee-tools-h">' . esc_html__( 'WeellooW Cache', 'wee-builder' ) . '</h2><button type="submit" class="button">' . esc_html__( 'Clear Files & Data', 'wee-builder' ) . '</button>';
		echo '<span class="description">' . esc_html__( 'Clear generated CSS, script and font files and cached data. They are made again the next time someone visits a page.', 'wee-builder' ) . '</span></form></section>';

		echo '<section class="wee-adm-card">';
		self::form( 'wee_tools_save' );
		self::toggle( 'safe_mode', __( 'Safe Mode', 'wee-builder' ), SafeMode::is_on(), __( 'Safe Mode lets you troubleshoot issues by loading the editor without the theme or any other plugin. It only affects this browser.', 'wee-builder' ) );
		echo '<br><br>';
		self::toggle( 'debug_bar', __( 'Debug Bar', 'wee-builder' ), DebugBar::is_on(), __( 'Debug Bar adds an admin bar menu that lists all the templates that are used on a page that is being displayed.', 'wee-builder' ) );
		echo '<p><button type="submit" class="button button-primary">' . esc_html__( 'Save Changes', 'wee-builder' ) . '</button></p></form></section>';
	}

	private static function replace_tab(): void {
		echo '<section class="wee-adm-card">';
		self::form( 'wee_tools_replace' );
		echo '<h2 class="wee-tools-h">' . esc_html__( 'Replace URL', 'wee-builder' ) . '</h2>';
		echo '<input type="url" name="from" required placeholder="http://old-url.com" aria-label="' . esc_attr__( 'Old URL', 'wee-builder' ) . '">';
		echo '<input type="url" name="to" required placeholder="http://new-url.com" aria-label="' . esc_attr__( 'New URL', 'wee-builder' ) . '">';
		echo '<button type="submit" class="button button-primary" data-c="' . esc_attr__( 'This changes your database and cannot be undone. Back it up first. Continue?', 'wee-builder' ) . '" onclick="return confirm(this.getAttribute(\'data-c\'))">' . esc_html__( 'Replace URL', 'wee-builder' ) . '</button>';
		echo '<span class="description">' . esc_html__( 'Enter your old and new URLs to update posts, page designs and settings. Back up your database first. The WordPress and Site Address settings are not changed.', 'wee-builder' ) . '</span></form></section>';
	}

	private static function maintenance_tab(): void {
		echo '<section class="wee-adm-card"><h2 class="wee-tools-h">' . esc_html__( 'Maintenance Mode', 'wee-builder' ) . '</h2>';

		if ( class_exists( '\WeeCore\Options\Maintenance' ) ) {
			echo '<a class="button" href="' . esc_url( admin_url( 'admin.php?page=weelloow-options#maintenance' ) ) . '">' . esc_html__( 'Open Maintenance Mode settings', 'wee-builder' ) . '</a>';
			echo '<span class="description">' . esc_html__( 'Maintenance Mode and Coming Soon are set in Global Options, so there is one place to change them.', 'wee-builder' ) . '</span>';
		} else {
			echo '<span class="description">' . esc_html__( 'Activate Wee Core to use Maintenance Mode.', 'wee-builder' ) . '</span>';
		}

		echo '</section>';
	}
}
