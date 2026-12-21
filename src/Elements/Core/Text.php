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
				'label'   => __( 'Paragraph', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => __( 'Add your text here.', 'wee-builder' ),
			),
			array(
				'key'     => 'tag',
				'label'   => __( 'Tag', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'p'    => 'p',
					'span' => 'span',
				),
				'default' => 'p',
			),
			array(
				'key'     => 'link',
				'label'   => __( 'Link', 'wee-builder' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
			array(
				'key'     => 'linkColor',
				'label'   => __( 'Link colour (links inside the text)', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		/* wee-patch-149 */
		$tag   = 'span' === $this->string( $node, 'tag' ) ? 'span' : 'p';
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );
		$html  = RichText::kses( $this->string( $node, 'html' ) );

		if ( '' !== $attrs ) {
			$html = '<a' . $attrs . '>' . (string) preg_replace( '#</?a\b[^>]*>#i', '', $html ) . '</a>';
		}

		$lc    = trim( $this->string( $node, 'linkColor' ) );
		$lc_ok = '' !== $lc && preg_match( '/^(#[0-9a-f]{3,8}|rgba?\([0-9., %]+\)|var\(--[a-z0-9-]+\)|inherit|currentcolor)$/i', $lc );

		return '<' . $tag . ' class="wee-text' . ( $lc_ok ? ' wee-text--lc' : '' ) . '"' . ( $lc_ok ? ' style="--wee-link:' . esc_attr( $lc ) . '"' : '' ) . '>' . $html . '</' . $tag . '>';
	}
}
