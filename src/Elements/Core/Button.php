<?php
/**
 * Button element: one link, `<a class="wee-button" href="...">text</a>`.
 *
 * The URL goes through Support\SafeUrl on input and esc_url() on output; an
 * empty or rejected URL renders the link without href. Opening in a new tab
 * always adds `noopener noreferrer` to rel.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\RichText;
use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class Button extends Element {

	/**
	 * Allowed rel values in the select.
	 *
	 * @var string[]
	 */
	public const REL = array( '', 'nofollow', 'sponsored', 'ugc' );

	public function type(): string {
		return 'button';
	}

	public function label(): string {
		return __( 'Button', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'text',
				'label'   => __( 'Button text', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => __( 'Click here', 'wee-builder' ),
			),
			array(
				'key'     => 'icon',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => '',
			),
			array(
				'key'     => 'iconPosition', // wee-patch-1261.
				'label'   => __( 'Icon position', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					''      => __( 'Before text', 'wee-builder' ),
					'after' => __( 'After text', 'wee-builder' ),
				),
				'default' => '',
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
			array(
				'key'     => 'rel',
				'label'   => __( 'Link relation', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					''          => __( 'None', 'wee-builder' ),
					'nofollow'  => 'nofollow',
					'sponsored' => 'sponsored',
					'ugc'       => 'ugc',
				),
				'default' => '',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		$href  = SafeUrl::esc( $this->string( $node, 'url' ) );
		$blank = true === $this->content( $node, 'target' );
		$rel   = $this->string( $node, 'rel' );
		$rels  = in_array( $rel, self::REL, true ) && '' !== $rel ? array( $rel ) : array();
		$attrs = '';

		if ( '' !== $href ) {
			$attrs .= ' href="' . $href . '"';
		}

		if ( $blank ) {
			$attrs .= ' target="_blank"';
			$rels[] = 'noopener';
			$rels[] = 'noreferrer';
		}

		if ( array() !== $rels ) {
			$attrs .= ' rel="' . esc_attr( implode( ' ', $rels ) ) . '"';
		}

		$slug = $this->string( $node, 'icon' );
		$svg  = '' !== $slug && Icon::has( $slug ) ? '<span class="wee-w-icon" aria-hidden="true">' . Icon::svg( $slug ) . '</span>' : '';

		$text = (string) preg_replace( '#</?a\b[^>]*>#i', '', RichText::kses( $this->string( $node, 'text' ) ) );

		return '<a class="wee-button' . ( '' !== $svg ? ' wee-button--icon' : '' ) . '"' . $attrs . '>' . ( 'after' === $this->string( $node, 'iconPosition' ) ? $text . $svg : $svg . $text ) . '</a>';
	}
}
