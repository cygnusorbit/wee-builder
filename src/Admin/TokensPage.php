<?php
/**
 * The "Design Tokens" screen: site colours (with optional dark values), font
 * stacks and sizes, saved through Style\GlobalStyles (same data as the
 * editor's Global styles panel, same undo history).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Style\GlobalStyles;

defined( 'ABSPATH' ) || exit;

final class TokensPage {

	public const SLUG = 'weelloow-tokens';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_filter( 'wee_builder_admin_pages', array( self::class, 'shell_pages' ) );
		add_action( 'admin_post_wee_tokens_save', array( self::class, 'handle_save' ) );
		add_action( 'admin_post_wee_tokens_undo', array( self::class, 'handle_undo' ) );
		add_action( 'admin_post_wee_tokens_redo', array( self::class, 'handle_redo' ) );
		add_action( 'admin_head', array( self::class, 'css' ) );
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
			'title'      => __( 'Design Tokens', 'wee-builder' ),
			'capability' => 'manage_options',
			'callback'   => array( self::class, 'render' ),
			'group'      => 'primary',
			'order'      => 30,
			'icon'       => 'dashicons-art',
		);

		return $pages;
	}

	public static function url( string $notice = '' ): string {
		$url = admin_url( 'admin.php?page=' . self::SLUG );

		return '' === $notice ? $url : add_query_arg( 'wee_notice', $notice, $url );
	}

	private static function authorize( string $action ): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( $action );
	}

	private static function back( string $notice ): void {
		wp_safe_redirect( self::url( $notice ) );

		if ( ! defined( 'WEE_BUILDER_TESTING' ) ) {
			exit;
		}
	}

	/**
	 * Tokens from the form, as GlobalStyles expects them.
	 *
	 * @param mixed $raw The `t` array of the form.
	 * @return array<string,mixed>
	 */
	public static function from_form( mixed $raw ): array {
		$raw  = is_array( $raw ) ? $raw : array();
		$keep    = GlobalStyles::get();
		$managed = GlobalStyles::managed();
		$out     = array( 'colors' => array(), 'fonts' => array(), 'sizes' => array(), 'showThemeColors' => $keep['showThemeColors'] );

		foreach ( array( 'colors' => 'value', 'fonts' => 'stack', 'sizes' => 'value' ) as $kind => $field ) {
			$rows = isset( $raw[ $kind ] ) && is_array( $raw[ $kind ] ) ? $raw[ $kind ] : array();

			foreach ( $rows as $row ) {
				if ( ! is_array( $row ) ) {
					continue;
				}

				$name  = isset( $row['name'] ) && is_string( $row['name'] ) ? trim( $row['name'] ) : '';
				$value = isset( $row[ $field ] ) && is_string( $row[ $field ] ) ? trim( $row[ $field ] ) : '';
				$slug  = isset( $row['slug'] ) && is_string( $row['slug'] ) && '' !== $row['slug'] ? $row['slug'] : sanitize_title( $name );

				if ( '' === $slug || '' === $value ) {
					continue;
				}

				$item = array( 'slug' => $slug, 'name' => $name, $field => $value );

				if ( 'colors' === $kind && isset( $row['has_dark'], $row['dark'] ) && '1' === $row['has_dark'] && is_string( $row['dark'] ) && '' !== trim( $row['dark'] ) ) {
					$item['dark'] = trim( $row['dark'] );
				}

				if ( 'colors' === $kind && isset( $managed[ $slug ] ) ) {
					// Owned by the Options page: keep what was saved, never copy the managed value.
					$saved = array_values( array_filter( $keep['colors'], static fn( $c ) => $c['slug'] === $slug ) );
					if ( array() === $saved ) {
						continue;
					}
					$item['value'] = $saved[0]['value'];
				}

				$out[ $kind ][] = $item;
			}
		}

		return $out;
	}

	public static function handle_save(): void {
		self::authorize( 'wee_tokens_save' );

		$raw = isset( $_POST['t'] ) && is_array( $_POST['t'] ) ? wp_unslash( $_POST['t'] ) : array(); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- sanitized by GlobalStyles::save().
		GlobalStyles::save( self::from_form( $raw ) );
		self::back( 'saved' );
	}

	public static function handle_undo(): void {
		self::authorize( 'wee_tokens_undo' );
		self::back( null !== GlobalStyles::revert() ? 'undone' : 'error' );
	}

	public static function handle_redo(): void {
		self::authorize( 'wee_tokens_redo' );
		self::back( null !== GlobalStyles::redo() ? 'redone' : 'error' );
	}

	public static function css(): void {
		if ( ! isset( $_GET['page'] ) || self::SLUG !== $_GET['page'] ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}

		echo '<style>.wee-tok .wee-adm-card{margin-bottom:16px}.wee-tok table{border-collapse:collapse;width:100%}.wee-tok th{text-align:left;font-size:12px;color:#646970;padding:4px 8px}.wee-tok td{padding:4px 8px;vertical-align:middle}.wee-tok input[type=text]{width:100%}.wee-tok .sw{display:inline-block;width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1);vertical-align:middle}/* wee-tok-pal v1 */.wee-tok tbody tr{border-top:1px solid #e0e3e7}.wee-tok input[type=text]{height:31px;border:1px solid #dfdfdf;border-radius:2px;padding:0 12px;font-size:14px;color:#32373c}.wee-tok tr.is-managed input[readonly]{background:#f6f7f7}.wee-tok .own{font-size:12px;color:#646970}.wee-tok .own a{text-decoration:none}.wee-tok .slug{color:#646970;font-family:monospace;font-size:12px}.wee-tok .wee-switch{position:relative;width:40px;height:22px;border:0;border-radius:11px;background:#8c8f94;cursor:pointer;padding:0;vertical-align:middle}.wee-tok .wee-switch[aria-checked=true]{background:#2271b1}.wee-tok .wee-switch__thumb{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.wee-tok .wee-switch[aria-checked=true] .wee-switch__thumb{transform:translateX(18px)}.wee-tok .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}@media(max-width:782px){.wee-tok td,.wee-tok th{display:block}}</style>';
	}

	private static function swatch( string $value ): string {
		return 1 === preg_match( '/\A[#a-zA-Z0-9(),.%\s-]{3,60}\z/', $value ) ? '<i class="sw" style="background:' . esc_attr( $value ) . '"></i>' : '<i class="sw"></i>';
	}

	private static function switch_html( string $name, string $id, bool $on, string $label ): string {
		return '<input type="hidden" name="' . esc_attr( $name ) . '" id="' . esc_attr( $id ) . '" value="' . ( $on ? '1' : '0' ) . '"><button type="button" class="wee-switch" role="switch" aria-checked="' . ( $on ? 'true' : 'false' ) . '" aria-label="' . esc_attr( $label ) . '" onclick="var t=this,i=document.getElementById(\'' . esc_js( $id ) . '\'),o=t.getAttribute(\'aria-checked\')!==\'true\';t.setAttribute(\'aria-checked\',o?\'true\':\'false\');i.value=o?\'1\':\'0\'"><span class="wee-switch__thumb"></span></button>';
	}

	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to access this page.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		$tokens = GlobalStyles::get();
		$notice = isset( $_GET['wee_notice'] ) ? sanitize_key( wp_unslash( (string) $_GET['wee_notice'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$texts  = array( 'saved' => __( 'Design tokens saved.', 'wee-builder' ), 'undone' => __( 'Went back to the earlier save.', 'wee-builder' ), 'redone' => __( 'Brought the change back.', 'wee-builder' ) );

		echo '<div class="wrap wee-adm-wrap wee-tok"><h1 class="screen-reader-text">' . esc_html__( 'Design Tokens', 'wee-builder' ) . '</h1>';

		if ( isset( $texts[ $notice ] ) ) {
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html( $texts[ $notice ] ) . '</p></div>';
		} elseif ( 'error' === $notice ) {
			echo '<div class="notice notice-error"><p>' . esc_html__( 'Nothing to change.', 'wee-builder' ) . '</p></div>';
		}

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		wp_nonce_field( 'wee_tokens_save' );
		echo '<input type="hidden" name="action" value="wee_tokens_save">';

		// Colours.
		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'Colours', 'wee-builder' ) . '</h2><p>' . esc_html__( 'Used as var(--wee-color-name). A dark value is used when the visitor switches to dark mode.', 'wee-builder' ) . '</p><table><thead><tr><th></th><th>' . esc_html__( 'Name', 'wee-builder' ) . '</th><th>' . esc_html__( 'Light value', 'wee-builder' ) . '</th><th>' . esc_html__( 'Has dark value', 'wee-builder' ) . '</th><th>' . esc_html__( 'Dark value', 'wee-builder' ) . '</th></tr></thead><tbody>';
		$managed  = GlobalStyles::managed();
		$colors   = $tokens['colors'];
		$colors[] = array( 'slug' => '', 'name' => '', 'value' => '' );

		foreach ( $colors as $i => $c ) {
			$has = isset( $c['dark'] );
			$n   = 't[colors][' . $i . ']';

			echo '<tr><td>' . self::swatch( (string) ( $managed[ $c['slug'] ] ?? $c['value'] ) ) . '</td><td><input type="hidden" name="' . esc_attr( $n ) . '[slug]" value="' . esc_attr( (string) $c['slug'] ) . '"><input type="text" name="' . esc_attr( $n ) . '[name]" value="' . esc_attr( (string) $c['name'] ) . '" placeholder="' . esc_attr( '' === $c['slug'] ? __( 'New colour name', 'wee-builder' ) : '' ) . '" aria-label="' . esc_attr__( 'Name', 'wee-builder' ) . '">' . ( '' !== $c['slug'] ? '<div class="slug">--wee-color-' . esc_html( (string) $c['slug'] ) . '</div>' : '' ) . '</td>';
			$locked = isset( $managed[ $c['slug'] ] );
			echo '<td><input type="text" name="' . esc_attr( $n ) . '[value]" value="' . esc_attr( (string) ( $locked ? $managed[ $c['slug'] ] : $c['value'] ) ) . '" aria-label="' . esc_attr__( 'Light value', 'wee-builder' ) . '"' . ( $locked ? ' readonly title="' . esc_attr__( 'Set in WeellooW > Options > Colors', 'wee-builder' ) . '"' : '' ) . '></td>';
			echo '<td>' . self::switch_html( $n . '[has_dark]', 'wee-tok-dk-' . (int) $i, $has, __( 'Has dark value', 'wee-builder' ) ) . '</td>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped in switch_html().
			echo '<td><input type="text" name="' . esc_attr( $n ) . '[dark]" value="' . esc_attr( $has ? (string) $c['dark'] : '' ) . '" aria-label="' . esc_attr__( 'Dark value', 'wee-builder' ) . '"></td></tr>';
		}

		$only   = array_diff_key( $managed, array_column( $tokens['colors'], null, 'slug' ) );
		$labels = GlobalStyles::managed_labels();
		$link   = '<a href="' . esc_url( admin_url( 'admin.php?page=weelloow-options#colors' ) ) . '">' . esc_html__( 'Set in WeellooW > Options > Colors', 'wee-builder' ) . '</a>';

		$shown = array();

		foreach ( $tokens['colors'] as $c ) {
			if ( isset( $labels[ $c['slug'] ] ) ) {
				$shown[ $labels[ $c['slug'] ] ] = true;
			}
		}

		foreach ( $only as $slug => $value ) {
			if ( isset( $labels[ $slug ] ) && isset( $shown[ $labels[ $slug ] ] ) ) {
				continue;
			}

			echo '<tr class="is-managed"><td>' . self::swatch( (string) $value ) . '</td><td>' . esc_html( $labels[ $slug ] ?? (string) $slug ) . '<div class="slug">--wee-color-' . esc_html( (string) $slug ) . '</div></td><td><input type="text" value="' . esc_attr( (string) $value ) . '" readonly aria-label="' . esc_attr__( 'Light value', 'wee-builder' ) . '"></td><td></td><td class="own">' . $link . '</td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
		}

		echo '</tbody></table>';

		echo '</section>';

		// Fonts and sizes.
		foreach ( array( 'fonts' => array( 'stack', __( 'Fonts', 'wee-builder' ), __( 'Font stack', 'wee-builder' ), '--wee-font-' ), 'sizes' => array( 'value', __( 'Sizes', 'wee-builder' ), __( 'Size', 'wee-builder' ), '--wee-size-' ) ) as $kind => $def ) {
			echo '<section class="wee-adm-card"><h2>' . esc_html( $def[1] ) . '</h2><table><thead><tr><th>' . esc_html__( 'Name', 'wee-builder' ) . '</th><th>' . esc_html( $def[2] ) . '</th></tr></thead><tbody>';
			$rows   = $tokens[ $kind ];
			$rows[] = array( 'slug' => '', 'name' => '', $def[0] => '' );

			foreach ( $rows as $i => $r ) {
				$n = 't[' . $kind . '][' . $i . ']';

				echo '<tr><td><input type="hidden" name="' . esc_attr( $n ) . '[slug]" value="' . esc_attr( (string) $r['slug'] ) . '"><input type="text" name="' . esc_attr( $n ) . '[name]" value="' . esc_attr( (string) $r['name'] ) . '" placeholder="' . esc_attr( '' === $r['slug'] ? __( 'New name', 'wee-builder' ) : '' ) . '" aria-label="' . esc_attr__( 'Name', 'wee-builder' ) . '">' . ( '' !== $r['slug'] ? '<div class="slug">' . esc_html( $def[3] . $r['slug'] ) . '</div>' : '' ) . '</td><td><input type="text" name="' . esc_attr( $n ) . '[' . esc_attr( $def[0] ) . ']" value="' . esc_attr( (string) $r[ $def[0] ] ) . '" aria-label="' . esc_attr( $def[2] ) . '"></td></tr>';
			}

			echo '</tbody></table></section>';
		}

		echo '<p class="bar"><button class="button button-primary button-large">' . esc_html__( 'Save design tokens', 'wee-builder' ) . '</button></p></form>';

		echo '<div class="bar">';

		foreach ( array( 'undo' => array( GlobalStyles::has_previous(), __( 'Undo last save', 'wee-builder' ) ), 'redo' => array( GlobalStyles::has_next(), __( 'Redo', 'wee-builder' ) ) ) as $act => $def ) {
			if ( ! $def[0] ) {
				continue;
			}

			echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
			wp_nonce_field( 'wee_tokens_' . $act );
			echo '<input type="hidden" name="action" value="wee_tokens_' . esc_attr( $act ) . '"><button class="button">' . esc_html( $def[1] ) . '</button></form>';
		}

		echo '</div></div>';
	}
}
