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
			$this->f_select(
				'variant',
				__( 'Look', 'wee-builder' ),
				array(
					'switch' => __( 'Switch with label', 'wee-builder' ),
					'icon'   => __( 'Square icon button', 'wee-builder' ),
				),
				'switch'
			),
			$this->f_text( 'lightLabel', __( 'Label in dark mode', 'wee-builder' ), __( 'Light', 'wee-builder' ) ),
			$this->f_text( 'darkLabel', __( 'Label in light mode', 'wee-builder' ), __( 'Dark', 'wee-builder' ) ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		$variant = 'icon' === $this->string( $node, 'variant' ) ? ' wee-scheme--icon' : '';
		$icons   = '' === $variant ? '' : '<svg class="wee-scheme__icon wee-scheme__icon--sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
			. '<svg class="wee-scheme__icon wee-scheme__icon--moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

		return '<button type="button" class="wee-scheme' . $variant . '" data-wee-scheme-toggle aria-pressed="false" data-light="' . esc_attr( $this->string( $node, 'lightLabel' ) ) . '" data-dark="' . esc_attr( $this->string( $node, 'darkLabel' ) ) . '">'
			. $icons . '<span class="wee-scheme__track" aria-hidden="true"><span class="wee-scheme__knob"></span></span>'
			. '<span class="wee-scheme__label">' . esc_html( $this->string( $node, 'darkLabel' ) ) . '</span></button>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'variant' );
	}
}
