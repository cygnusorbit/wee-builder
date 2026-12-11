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
use WeeBuilder\Support\RichText;
use WeeBuilder\Support\SafeUrl;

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
				'label'   => __( 'Title', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => __( 'Add your heading', 'wee-builder' ),
			),
			array(
				'key'     => 'level',
				'label'   => __( 'Tag', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'1' => 'H1',
					'2' => 'H2',
					'3' => 'H3',
					'4' => 'H4',
					'5' => 'H5',
					'6' => 'H6',
					'span' => 'span',
				),
				'default' => '2',
			),
			array(
				'key'     => 'url',
				'label'   => __( 'Link', 'wee-builder' ),
				'type'    => 'url',
				'default' => '',
			),
			array(
				'key'     => 'target',
				'label'   => __( 'Open in new tab', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		$level = $this->string( $node, 'level' );
		$tag   = 'span' === $level ? 'span' : 'h' . ( 1 === preg_match( '/\A[1-6]\z/', $level ) ? $level : '2' );
		$text  = RichText::kses( $this->string( $node, 'text' ) );
		$href  = SafeUrl::esc( $this->string( $node, 'url' ) );

		if ( '' !== $href ) {
			$text  = (string) preg_replace( '#</?a\b[^>]*>#i', '', $text );
			$blank = true === $this->content( $node, 'target' );
			$text  = '<a href="' . $href . '"' . ( $blank ? ' target="_blank" rel="noopener noreferrer"' : '' ) . '>' . $text . '</a>';
		}

		return '<' . $tag . ' class="wee-heading">' . $text . '</' . $tag . '>';
	}
}
