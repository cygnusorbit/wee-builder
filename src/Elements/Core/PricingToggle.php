<?php
/**
 * Pricing toggle element: a slide switch between Monthly and Yearly. It sets
 * data-wee-period on the nearest .wee-container (or the document) so every
 * pricing plan inside follows it (assets/widgets.js).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class PricingToggle extends WidgetBase {

	public function type(): string {
		return 'pricing-toggle';
	}

	public function label(): string {
		return __( 'Pricing toggle', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'monthlyLabel', __( 'Monthly label', 'wee-builder' ), __( 'Monthly', 'wee-builder' ) ),
			$this->f_text( 'yearlyLabel', __( 'Yearly label', 'wee-builder' ), __( 'Yearly', 'wee-builder' ) ),
			$this->f_text( 'save', __( 'Save note', 'wee-builder' ), __( 'Save 20%', 'wee-builder' ) ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		$save = $this->string( $node, 'save' );

		return '<div class="wee-ptoggle" data-wee-ptoggle><span class="wee-ptoggle__label is-on" data-for="monthly">' . esc_html( $this->string( $node, 'monthlyLabel' ) ) . '</span>'
			. '<button type="button" class="wee-ptoggle__switch" role="switch" aria-checked="false" aria-label="' . esc_attr__( 'Bill yearly', 'wee-builder' ) . '"><span class="wee-ptoggle__knob"></span></button>'
			. '<span class="wee-ptoggle__label" data-for="yearly">' . esc_html( $this->string( $node, 'yearlyLabel' ) ) . '</span>'
			. ( '' !== $save ? '<span class="wee-ptoggle__save">' . esc_html( $save ) . '</span>' : '' ) . '</div>';
	}
}
