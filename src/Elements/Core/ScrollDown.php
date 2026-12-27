<?php
/**
 * Scroll Down element (wee-patch-456): an animated "scroll" cue for the bottom of a hero: an arrow, a mouse or a line. It scrolls smoothly to an anchor, or one screen further when no anchor is set.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class ScrollDown extends WidgetBase {

	public function type(): string {
		return 'scroll-down';
	}

	public function label(): string {
		return __( 'Scroll Down', 'wee-builder' );
	}

	public function category(): string {
		return 'widgets';
	}

	public function icon(): string {
		return 'icon';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array( Assets::SITE_UI );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'label', __( 'Label (optional)', 'wee-builder' ), 'Scroll' ),
			$this->f_text( 'target', __( 'Anchor (#section-id) or link', 'wee-builder' ), '#' ),
			$this->f_select( 'style', __( 'Style', 'wee-builder' ), array( 'arrow' => __( 'Arrow', 'wee-builder' ), 'mouse' => __( 'Mouse', 'wee-builder' ), 'line' => __( 'Line', 'wee-builder' ) ), 'arrow' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$style  = $this->pick( $node, 'style', array( 'arrow', 'mouse', 'line' ) );
		$label  = $this->string( $node, 'label' );
		$target = $this->string( $node, 'target' );
		$href   = '' !== $target ? $target : '#';
		$href   = '#' === $href[0] ? '#' . preg_replace( '/[^A-Za-z0-9_\-]/', '', substr( $href, 1 ) ) : esc_url( $href );
		$href   = '' !== $href ? $href : '#';
		$name   = '' !== $label ? $label : __( 'Scroll down', 'wee-builder' );

		return '<a class="wee-scrolldown wee-scrolldown--' . esc_attr( $style ) . '" href="' . esc_attr( $href ) . '" data-wee-scrolldown' . ( '' === $label ? ' aria-label="' . esc_attr( $name ) . '"' : '' ) . '>'
			. ( '' !== $label ? '<span class="wee-scrolldown__label">' . esc_html( $label ) . '</span>' : '' )
			. '<span class="wee-scrolldown__icon" aria-hidden="true"></span></a>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'style' );
	}
}
