<?php
/**
 * Heading element: `<hN class="wee-heading">text</hN>`, N from 1 to 6.
 *
 * The text is plain (no markup) and printed with esc_html().
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Heading extends Element {

	public function type(): string {
		return 'heading';
	}

	public function label(): string {
		return __( 'Heading', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'text',
				'label'   => __( 'Text', 'wee-builder' ),
				'type'    => 'text',
				'default' => __( 'Add your heading', 'wee-builder' ),
			),
			array(
				'key'     => 'level',
				'label'   => __( 'Heading level', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'1' => 'H1',
					'2' => 'H2',
					'3' => 'H3',
					'4' => 'H4',
					'5' => 'H5',
					'6' => 'H6',
				),
				'default' => '2',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		$level = $this->string( $node, 'level' );
		$level = 1 === preg_match( '/\A[1-6]\z/', $level ) ? $level : '2';

		return '<h' . $level . ' class="wee-heading">' . esc_html( $this->string( $node, 'text' ) ) . '</h' . $level . '>';
	}
}
