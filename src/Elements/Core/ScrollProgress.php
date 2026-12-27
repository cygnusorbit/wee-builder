<?php
/**
 * Scroll progress element: a thin bar fixed to the top (or bottom) of the
 * screen that fills as the page scrolls (assets/motion.js).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class ScrollProgress extends WidgetBase {

	public function type(): string {
		return 'scroll-progress';
	}

	public function label(): string {
		return __( 'Scroll progress', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_select(
				'edge',
				__( 'Edge', 'wee-builder' ),
				array(
					'top'    => __( 'Top', 'wee-builder' ),
					'bottom' => __( 'Bottom', 'wee-builder' ),
				),
				'top'
			),
			$this->f_number( 'height', __( 'Height', 'wee-builder' ), 4, 2, 16, 'px' ),
		);
	}

	public function scripts(): array {
		return array( Assets::MOTION );
	}

	public function render( array $node, string $children_html ): string {
		$edge   = $this->pick( $node, 'edge', array( 'top', 'bottom' ) );
		$height = $this->int( $node, 'height', 4, 2, 16 );

		return '<div class="wee-scroll-progress wee-scroll-progress--' . $edge . '" data-wee-scroll-progress role="progressbar" aria-label="' . esc_attr__( 'Reading progress', 'wee-builder' ) . '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style="height:' . $height . 'px"><div class="wee-scroll-progress__fill"></div></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'height' );
	}
}
