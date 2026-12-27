<?php
/**
 * Counter Circle element (Avada parity, patch 294): a ring that fills to a value, with the
 * number counting up when it scrolls into view. Filled and unfilled colours come from
 * WeellooW Options > Builder Elements > Counter Circles.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class CounterCircle extends WidgetBase {

	public function type(): string {
		return 'counter-circle';
	}

	public function label(): string {
		return __( 'Counter Circle', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_number( 'value', __( 'Filled amount', 'wee-builder' ), 75, 0, 100, '%' ),
			$this->f_text( 'label', __( 'Text inside (empty shows the number)', 'wee-builder' ), '' ),
			$this->f_text( 'title', __( 'Title below', 'wee-builder' ), '' ),
			$this->f_number( 'size', __( 'Size', 'wee-builder' ), 160, 60, 600, 'px' ),
			$this->f_number( 'thickness', __( 'Ring thickness', 'wee-builder' ), 8, 1, 40, 'px' ),
			$this->f_number( 'speed', __( 'Animation speed', 'wee-builder' ), 1500, 0, 10000, 'ms' ),
		);
	}

	public function scripts(): array {
		return array( Assets::COUNTER );
	}

	public function render( array $node, string $children_html ): string {
		$value = $this->int( $node, 'value', 75, 0, 100 );
		$size  = $this->int( $node, 'size', 160, 60, 600 );
		$thick = $this->int( $node, 'thickness', 8, 1, 40 );
		$speed = $this->int( $node, 'speed', 1500, 0, 10000 );
		$label = $this->string( $node, 'label' );
		$title = $this->string( $node, 'title' );
		$r     = 50 - ( $thick / $size * 100 ) / 2;
		$inner = '' !== $label ? esc_html( $label ) : '<span class="wee-counter__number" data-wee-counter-start="0" data-wee-counter-end="' . $value . '" data-wee-counter-duration="' . $speed . '">' . $value . '</span>%';

		return '<figure class="wee-counter-circle" style="--wee-cc-size:' . $size . 'px;--wee-cc-value:' . $value . ';--wee-cc-speed:' . $speed . 'ms">'
			. '<span class="wee-counter-circle__ring" role="img" aria-label="' . esc_attr( $value . '%' ) . '">'
			. '<svg viewBox="0 0 100 100" focusable="false" aria-hidden="true"><circle class="wee-counter-circle__track" cx="50" cy="50" r="' . $r . '" stroke-width="' . round( $thick / $size * 100, 2 ) . '" pathLength="100"/>'
			. '<circle class="wee-counter-circle__fill" cx="50" cy="50" r="' . $r . '" stroke-width="' . round( $thick / $size * 100, 2 ) . '" pathLength="100"/></svg>'
			. '<span class="wee-counter-circle__value">' . $inner . '</span></span>'
			. ( '' !== $title ? '<figcaption class="wee-counter-circle__title">' . esc_html( $title ) . '</figcaption>' : '' )
			. '</figure>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'thickness' );
	}
}
