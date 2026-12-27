<?php
/**
 * Page settings > Section rail: a switch on every public post type that prints the fixed side rail
 * (ruler, section names flying to it) with sections detected from the page. Patch 398.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Frontend;
use WeeBuilder\Render\Renderer;

defined( 'ABSPATH' ) || exit;

final class PageRail {

	public const META  = '_wee_rail';
	private const NONCE = 'wee_rail_save';

	public static function hooks(): void {
		add_action( 'add_meta_boxes', array( self::class, 'box' ) );
		add_action( 'save_post', array( self::class, 'save' ), 10, 2 );
		add_action( 'wp_footer', array( self::class, 'print_rail' ), 5 );
	}

	public static function box(): void {
		if ( class_exists( '\\WeeCore\\Options\\PageOptions' ) ) {
			return; // Wee Core shows it as a switch in Page Options > Layout.
		}

		foreach ( get_post_types( array( 'public' => true ) ) as $type ) {
			if ( 'attachment' === $type ) {
				continue;
			}
			add_meta_box( 'wee-page-rail', __( 'Section rail', 'wee-builder' ), array( self::class, 'render_box' ), $type, 'side', 'default' );
		}
	}

	public static function render_box( \WP_Post $post ): void {
		$on = '1' === (string) get_post_meta( $post->ID, self::META, true );
		wp_nonce_field( self::NONCE, self::NONCE );
		echo '<style>.wee-pr{display:flex;align-items:center;gap:10px}.wee-pr .wee-switch{position:relative;width:40px;height:22px;border:0;border-radius:11px;background:#8c8f94;cursor:pointer;padding:0;flex:none}.wee-pr .wee-switch[aria-checked=true]{background:#2271b1}.wee-pr .wee-switch__thumb{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.wee-pr .wee-switch[aria-checked=true] .wee-switch__thumb{transform:translateX(18px)}</style>';
		echo '<div class="wee-pr"><input type="hidden" name="wee_rail" id="wee-rail-val" value="' . ( $on ? '1' : '0' ) . '">'
			. '<button type="button" class="wee-switch" role="switch" aria-checked="' . ( $on ? 'true' : 'false' ) . '" aria-label="' . esc_attr__( 'Show the section rail', 'wee-builder' ) . '" onclick="var t=this,i=document.getElementById(\'wee-rail-val\'),o=t.getAttribute(\'aria-checked\')!==\'true\';t.setAttribute(\'aria-checked\',o?\'true\':\'false\');i.value=o?\'1\':\'0\'"><span class="wee-switch__thumb"></span></button>'
			. '<span>' . esc_html__( 'Show the section rail', 'wee-builder' ) . '</span></div>';
		echo '<p class="description">' . esc_html__( 'A ruler on the right where the section names fly in while you scroll. Sections are found from strips titled "02 / Name". A Section rail element placed on the page takes over.', 'wee-builder' ) . '</p>';
	}

	public static function save( int $post_id, \WP_Post $post ): void {
		if ( ! isset( $_POST[ self::NONCE ] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST[ self::NONCE ] ) ), self::NONCE ) ) {
			return;
		}
		if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}
		if ( isset( $_POST['wee_rail'] ) && '1' === sanitize_text_field( wp_unslash( $_POST['wee_rail'] ) ) ) {
			update_post_meta( $post_id, self::META, '1' );
		} else {
			delete_post_meta( $post_id, self::META );
		}
	}

	public static function print_rail(): void {
		// wee-patch-1406: no added rail inside the builder canvas.
		if ( ! is_singular() || \WeeBuilder\Canvas\CanvasPage::requested_id() ) {
			return;
		}

		$id = get_queried_object_id();
		// wee-patch-1361: an element marked "Show in section rail" brings the rail with it.
		$marked = ! \WeeBuilder\Elements\Core\SectionRail::$rendered && false !== strpos( (string) get_post_meta( $id, '_wee_data', true ), '"railShow":true' );

		if ( ! $marked && '1' !== (string) get_post_meta( $id, self::META, true ) ) {
			return;
		}

		// wee-patch-1405: with the global rail on, marked elements are listed by that rail.
		// wee-patch-1407: Page Options > Section Rail > Off, or the settings-driven rail prints it.
		$po = class_exists( '\\WeeCore\\Options\\PageOptions' ) ? \WeeCore\Options\PageOptions::current() : array();
		if ( 'no' === ( $po['rail'] ?? '' ) || \WeeBuilder\Extras\Site::adds_rail() ) {
			return;
		}

		$renderer = new Renderer();
		$tree     = array(
			'version' => 1,
			'root'    => array(
				array(
					'type'     => 'container',
					'content'  => array( 'contentWidth' => 'full' ),
					'children' => array(
						array(
							'type'     => 'column',
							'content'  => array( 'width' => '1_1' ),
							'children' => array(
								array( 'type' => 'section-rail', 'content' => array( 'auto' => true, 'sections' => '', 'fly' => true ) ),
							),
						),
					),
				),
			),
		);
		$out      = $renderer->render_with_css( $tree );
		$tokens   = Frontend::boot_assets( $renderer->scripts() );

		echo '<div data-wee-global-rail>';
		echo '<style>' . $tokens . $out['css'] . '</style>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built by the renderer.
		echo $out['html']; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped by the renderer.
		echo '</div>';
	}
}
