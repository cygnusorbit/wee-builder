<?php
/**
 * Divider element: a horizontal rule, `<hr class="wee-divider">`.
 * With an icon (Avada separator icon): `<div class="wee-divider-wrap" role="separator">`
 * holding a line, the icon and a line; the lines keep the `wee-divider` class.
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

	public function schema(): array {
		return array(
			array(
				'key'     => 'icon',
				'label'   => __( 'Icon in the middle', 'wee-builder' ),
				'type'    => 'icon',
				'default' => '',
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$slug = $this->content( $node, 'icon' );
		$svg  = is_string( $slug ) && '' !== $slug ? Icon::svg( $slug ) : '';

		if ( '' === $svg ) {
			return '<hr class="wee-divider">';
		}

		return '<div class="wee-divider-wrap" role="separator"><span class="wee-divider" aria-hidden="true"></span><span class="wee-divider__icon" aria-hidden="true">' . $svg . '</span><span class="wee-divider" aria-hidden="true"></span></div>';
	}
}
