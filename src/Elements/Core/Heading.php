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
				'key'     => 'highlight',
				'label'   => __( 'Highlighted words', 'wee-builder' ),
				'type'    => 'text',
				'default' => '',
				'help'    => __( 'The first match in the title gets the highlight colour (a two-tone heading).', 'wee-builder' ),
			),
			array(
				'key'     => 'highlightColor',
				'label'   => __( 'Highlight colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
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

	/**
	 * Wrap the first match of $mark (in text, never inside a tag) in the highlight span.
	 *
	 * @param string $html  Safe heading HTML.
	 * @param string $mark  Words to highlight.
	 * @param string $color Hex or var(--wee-*) colour; '' uses the accent colour.
	 */
	private static function highlight( string $html, string $mark, string $color ): string {
		$needle = esc_html( $mark );
		$style  = 1 === preg_match( '/\A(?:#[0-9a-fA-F]{3,8}|var\(--wee-[a-z0-9-]+\))\z/', $color ) ? ' style="--wee-hl:' . $color . '"' : '';
		$parts  = preg_split( '/(<[^>]*>)/', $html, -1, PREG_SPLIT_DELIM_CAPTURE );
		$done   = false;

		foreach ( is_array( $parts ) ? $parts : array() as $i => $part ) {
			if ( $done || '' === $part || '<' === $part[0] ) {
				continue;
			}

			$at = strpos( $part, $needle );

			if ( false !== $at ) {
				$parts[ $i ] = substr( $part, 0, $at ) . '<span class="wee-heading__hl"' . $style . '>' . $needle . '</span>' . substr( $part, $at + strlen( $needle ) );
				$done        = true;
			}
		}

		return implode( '', is_array( $parts ) ? $parts : array() );
	}

	public function render( array $node, string $children_html ): string {
		$level = $this->string( $node, 'level' );
		$tag   = 'span' === $level ? 'span' : 'h' . ( 1 === preg_match( '/\A[1-6]\z/', $level ) ? $level : '2' );
		$text  = RichText::kses( $this->string( $node, 'text' ) );
		$href  = SafeUrl::esc( $this->string( $node, 'url' ) );
		$mark  = trim( $this->string( $node, 'highlight' ) );

		if ( '' !== $mark ) {
			$text = self::highlight( $text, $mark, trim( $this->string( $node, 'highlightColor' ) ) );
		}

		if ( '' !== $href ) {
			$text  = (string) preg_replace( '#</?a\b[^>]*>#i', '', $text );
			$blank = true === $this->content( $node, 'target' );
			$text  = '<a href="' . $href . '"' . ( $blank ? ' target="_blank" rel="noopener noreferrer"' : '' ) . '>' . $text . '</a>';
		}

		return '<' . $tag . ' class="wee-heading">' . $text . '</' . $tag . '>';
	}
}
