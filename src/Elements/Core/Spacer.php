<?php
/**
 * Spacer element: empty vertical space, `<div class="wee-spacer" aria-hidden="true"></div>`.
 *
 * The height is style.minHeight (assets/frontend.css gives 40px by default).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Spacer extends Element {

	public function type(): string {
		return 'spacer';
	}

	public function label(): string {
		return __( 'Spacer', 'wee-builder' );
	}

	public function style_groups(): array {
		return array( 'size' );
	}

	public function render( array $node, string $children_html ): string {
		return '<div class="wee-spacer" aria-hidden="true"></div>';
	}
}
