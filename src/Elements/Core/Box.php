<?php
/**
 * Shared parts of the Image Box and Icon Box elements: title, description,
 * link and title tag fields, and the text body markup.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

abstract class Box extends Element {

	/**
	 * Allowed title tags.
	 *
	 * @var string[]
	 */
	public const TITLE_TAGS = array( 'h2', 'h3', 'h4', 'h5', 'h6', 'p' );

	/**
	 * Default title text.
	 */
	abstract protected function default_title(): string;

	/**
	 * Title, description, link and title tag fields.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	protected function text_fields(): array {
		return array(
			array(
				'key'     => 'title',
				'label'   => __( 'Title', 'wee-builder' ),
				'type'    => 'text',
				'default' => $this->default_title(),
			),
			array(
				'key'     => 'description',
				'label'   => __( 'Description', 'wee-builder' ),
				'type'    => 'textarea',
				'default' => __( 'Add a short description here.', 'wee-builder' ),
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
				'key'     => 'titleTag',
				'label'   => __( 'Title tag', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'h2' => 'H2',
					'h3' => 'H3',
					'h4' => 'H4',
					'h5' => 'H5',
					'h6' => 'H6',
					'p'  => 'P',
				),
				'default' => 'h3',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border', 'align' );
	}

	/**
	 * Link attributes of the node (leading space) or ''.
	 *
	 * @param array<string,mixed> $node Node.
	 */
	protected function link_attributes( array $node ): string {
		return Markup::link_attributes( $this->content( $node, 'link' ) );
	}

	/**
	 * `<div class="<block>__body">` with the title (linked when there is a
	 * link) and the description, or '' when both are empty.
	 *
	 * @param array<string,mixed> $node  Node.
	 * @param string              $block Block class, e.g. `wee-image-box`.
	 */
	protected function body( array $node, string $block ): string {
		$title = $this->string( $node, 'title' );
		$text  = $this->string( $node, 'description' );
		$tag   = $this->string( $node, 'titleTag' );
		$tag   = in_array( $tag, self::TITLE_TAGS, true ) ? $tag : 'h3';
		$link  = $this->link_attributes( $node );
		$html  = '';

		if ( '' !== $title ) {
			$inner = esc_html( $title );
			if ( '' !== $link ) {
				$inner = '<a class="' . $block . '__link"' . $link . '>' . $inner . '</a>';
			}
			$html .= '<' . $tag . ' class="' . $block . '__title">' . $inner . '</' . $tag . '>';
		}

		if ( '' !== $text ) {
			$html .= '<p class="' . $block . '__text">' . Markup::lines( $text ) . '</p>';
		}

		return '' === $html ? '' : '<div class="' . $block . '__body">' . $html . '</div>';
	}

	/**
	 * Wrap media (image or icon) in the link, hidden from assistive
	 * technology and the tab order (the title carries the same link).
	 *
	 * @param array<string,mixed> $node  Node.
	 * @param string              $media Media HTML (safe).
	 */
	protected function linked_media( array $node, string $media ): string {
		$link = $this->link_attributes( $node );

		return '' === $link || '' === $media ? $media : '<a' . $link . ' tabindex="-1" aria-hidden="true">' . $media . '</a>';
	}
}
