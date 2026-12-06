<?php
/**
 * Divider element: a horizontal rule, `<hr class="wee-divider">`.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Divider extends Element {

	public function type(): string {
		return 'divider';
	}

	public function label(): string {
		return __( 'Divider', 'wee-builder' );
	}

	public function style_groups(): array {
		return array( 'spacing', 'border', 'size' );
	}

	public function render( array $node, string $children_html ): string {
		return '<hr class="wee-divider">';
	}
}
