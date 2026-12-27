<?php
/**
 * Back to Top element (wee-patch-452): a round or square button fixed to a corner of the screen that appears after scrolling and returns the visitor to the top of the page.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class BackToTop extends WidgetBase {

	public function type(): string {
		return 'back-to-top';
	}

	public function label(): string {
		return __( 'Back to Top', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function icon(): string {
		return 'button';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array( Assets::SITE_UI );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'label', __( 'Accessible label', 'wee-builder' ), 'Back to top' ),
			$this->f_number( 'showAfter', __( 'Show after scrolling (px)', 'wee-builder' ), 400, 0, 5000, 'px' ),
			$this->f_number( 'size', __( 'Button size (px)', 'wee-builder' ), 44, 28, 96, 'px' ),
			$this->f_select( 'side', __( 'Corner', 'wee-builder' ), array( 'right' => __( 'Bottom right', 'wee-builder' ), 'left' => __( 'Bottom left', 'wee-builder' ) ), 'right' ),
			$this->f_select( 'shape', __( 'Shape', 'wee-builder' ), array( 'circle' => __( 'Circle', 'wee-builder' ), 'square' => __( 'Rounded square', 'wee-builder' ) ), 'circle' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$after = $this->int( $node, 'showAfter', 400, 0, 5000 );
		$size  = $this->int( $node, 'size', 44, 28, 96 );
		$side  = $this->pick( $node, 'side', array( 'right', 'left' ) );
		$shape = $this->pick( $node, 'shape', array( 'circle', 'square' ) );
		$label = $this->string( $node, 'label' );
		$label = '' !== $label ? $label : __( 'Back to top', 'wee-builder' );
		$class = 'wee-totop wee-totop--' . $side . ' wee-totop--' . $shape;

		return '<button type="button" class="' . esc_attr( $class ) . '" data-wee-totop data-after="' . $after . '" style="--wee-totop-size:' . $size . 'px" aria-label="' . esc_attr( $label ) . '">'
			. '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'
			. '</button>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'size', 'shape' );
	}
}
