<?php
/**
 * Custom cursor element: a ring that follows the mouse and grows over links.
 * Only fine pointers (mouse, trackpad) get it; touch devices and visitors who
 * prefer reduced motion see nothing. The native cursor stays visible.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class CustomCursor extends WidgetBase {

	public function type(): string {
		return 'custom-cursor';
	}

	public function label(): string {
		return __( 'Custom cursor', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_number( 'size', __( 'Ring size', 'wee-builder' ), 36, 16, 96, 'px' ),
		);
	}

	public function scripts(): array {
		return array( Assets::MOTION );
	}

	public function render( array $node, string $children_html ): string {
		$size = $this->int( $node, 'size', 36, 16, 96 );

		return '<div class="wee-cursor" data-wee-cursor aria-hidden="true" style="--wee-cursor-size:' . $size . 'px"></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'size' );
	}
}
