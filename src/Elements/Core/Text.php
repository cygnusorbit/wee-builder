<?php
/**
 * Text element: a paragraph of rich text, `<p class="wee-text">...</p>`.
 *
 * Inline markup is limited to Model\Sanitizer::RICHTEXT_TAGS and passed
 * through Support\RichText::kses() again on output (that allow-list, the
 * Support\SafeUrl schemes, unsafe href removed).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\RichText;

defined( 'ABSPATH' ) || exit;

final class Text extends Element {

	public function type(): string {
		return 'text';
	}

	public function label(): string {
		return __( 'Text', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'html',
				'label'   => __( 'Text', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => __( 'Add your text here.', 'wee-builder' ),
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		return '<p class="wee-text">' . RichText::kses( $this->string( $node, 'html' ) ) . '</p>';
	}
}
