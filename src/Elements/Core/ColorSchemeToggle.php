<?php
/**
 * Color scheme toggle element: a button that switches the site between its
 * light and dark token sets (Site tab > colours > Dark value). The choice is
 * kept in localStorage; with no choice the visitor's system setting decides.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class ColorSchemeToggle extends WidgetBase {

	public function type(): string {
		return 'color-scheme-toggle';
	}

	public function label(): string {
		return __( 'Dark mode toggle', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'lightLabel', __( 'Label in dark mode', 'wee-builder' ), __( 'Light', 'wee-builder' ) ),
			$this->f_text( 'darkLabel', __( 'Label in light mode', 'wee-builder' ), __( 'Dark', 'wee-builder' ) ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		return '<button type="button" class="wee-scheme" data-wee-scheme-toggle aria-pressed="false" data-light="' . esc_attr( $this->string( $node, 'lightLabel' ) ) . '" data-dark="' . esc_attr( $this->string( $node, 'darkLabel' ) ) . '">'
			. '<span class="wee-scheme__track" aria-hidden="true"><span class="wee-scheme__knob"></span></span>'
			. '<span class="wee-scheme__label">' . esc_html( $this->string( $node, 'darkLabel' ) ) . '</span></button>';
	}
}
