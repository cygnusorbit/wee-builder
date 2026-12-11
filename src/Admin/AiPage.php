<?php
/**
 * Settings > AI: the API key and model used by the "Improve" button.
 * The key is write-only: it is never printed back (a blank field keeps it).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Ai\Improver;

defined( 'ABSPATH' ) || exit;

final class AiPage {

	public const SLUG = 'weelloow-ai';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_filter( 'wee_builder_admin_pages', array( self::class, 'shell_pages' ) );
		add_action( 'admin_post_wee_ai_save', array( self::class, 'handle_save' ) );
	}

	/**
	 * @param mixed $pages Screens.
	 * @return mixed
	 */
	public static function shell_pages( $pages ) {
		if ( ! is_array( $pages ) ) {
			return $pages;
		}

		$pages[ self::SLUG ] = array(
			'title'      => __( 'AI', 'wee-builder' ),
			'capability' => 'manage_options',
			'callback'   => array( self::class, 'render' ),
			'group'      => 'primary',
			'order'      => 40,
			'icon'       => 'dashicons-lightbulb',
		);

		return $pages;
	}

	public static function handle_save(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( 'wee_ai_save' );

		$key   = isset( $_POST['wee_ai_key'] ) && is_string( $_POST['wee_ai_key'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['wee_ai_key'] ) ) ) : '';
		$model = isset( $_POST['wee_ai_model'] ) && is_string( $_POST['wee_ai_model'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['wee_ai_model'] ) ) ) : '';
		$clear = isset( $_POST['wee_ai_clear'] ) && '1' === $_POST['wee_ai_clear'];

		if ( $clear ) {
			delete_option( Improver::OPTION_KEY );
		} elseif ( '' !== $key ) {
			update_option( Improver::OPTION_KEY, $key, false );
		}

		update_option( Improver::OPTION_MODEL, 1 === preg_match( '/^[A-Za-z0-9._-]{3,64}$/', $model ) ? $model : Improver::DEFAULT_MODEL, false );

		wp_safe_redirect( add_query_arg( 'wee_notice', 'saved', admin_url( 'admin.php?page=' . self::SLUG ) ) );

		if ( ! defined( 'WEE_BUILDER_TESTING' ) ) {
			exit;
		}
	}

	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to access this page.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		$saved = isset( $_GET['wee_notice'] ) && 'saved' === $_GET['wee_notice']; // phpcs:ignore WordPress.Security.NonceVerification

		echo '<div class="wrap wee-adm-wrap"><h1>' . esc_html__( 'AI', 'wee-builder' ) . '</h1>';

		if ( $saved ) {
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__( 'Saved.', 'wee-builder' ) . '</p></div>';
		}

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><section class="wee-adm-card">';
		wp_nonce_field( 'wee_ai_save' );
		echo '<input type="hidden" name="action" value="wee_ai_save">';
		echo '<h2>' . esc_html__( 'Improve button', 'wee-builder' ) . '</h2><p>' . esc_html__( 'The Improve button in the editor sends the text of that field to the Anthropic API to fix and polish it. The key stays on this server.', 'wee-builder' ) . '</p>';
		echo '<p><label>' . esc_html__( 'Anthropic API key', 'wee-builder' ) . '<br><input type="password" name="wee_ai_key" class="regular-text" autocomplete="off" placeholder="' . esc_attr( '' !== Improver::key() ? __( 'A key is saved. Leave blank to keep it.', 'wee-builder' ) : 'sk-ant-...' ) . '"></label></p>';
		echo '<p><label>' . esc_html__( 'Model', 'wee-builder' ) . '<br><input type="text" name="wee_ai_model" class="regular-text" value="' . esc_attr( Improver::model() ) . '"></label></p>';
		// wee-patch-153: slide toggle instead of a checkbox.
		echo '<style>.wee-ai-sw{position:relative;width:40px;height:22px;border:0;border-radius:11px;background:#8c8f94;cursor:pointer;padding:0;vertical-align:middle}.wee-ai-sw[aria-checked=true]{background:#2271b1}.wee-ai-sw span{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.wee-ai-sw[aria-checked=true] span{transform:translateX(18px)}</style>';
		echo '<p><input type="hidden" name="wee_ai_clear" id="wee_ai_clear" value="0"><button type="button" class="wee-ai-sw" role="switch" aria-checked="false" aria-label="' . esc_attr__( 'Remove the saved key', 'wee-builder' ) . '" onclick="var o=this.getAttribute(\'aria-checked\')!==\'true\';this.setAttribute(\'aria-checked\',o?\'true\':\'false\');document.getElementById(\'wee_ai_clear\').value=o?\'1\':\'0\'"><span></span></button> ' . esc_html__( 'Remove the saved key', 'wee-builder' ) . '</p>';
		echo '<p><button type="submit" class="button button-primary">' . esc_html__( 'Save', 'wee-builder' ) . '</button></p>';
		echo '</section></form></div>';
	}
}
