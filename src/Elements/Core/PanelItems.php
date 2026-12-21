<?php
/**
 * Shared base of the Tabs and Accordion elements: a repeater of items
 * `{ title (text), content (richtext) }` and helpers to read them back.
 *
 * Item titles are plain text (escaped on output); item content is rich
 * text through the same wp_kses allow-list as the Text element
 * (Model\Sanitizer::RICHTEXT_TAGS, safe URL schemes, Support\RichText),
 * again on output.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\RichText;

defined( 'ABSPATH' ) || exit;

abstract class PanelItems extends Element {

	/**
	 * Most items.
	 */
	public const MAX_ITEMS = 20;

	/**
	 * The `items` repeater field.
	 *
	 * @param string $label      Field label.
	 * @param string $item_label Label of one item ("Tab", "Item").
	 * @return array<string,mixed>
	 */
	protected function items_field( string $label, string $item_label ): array {
		$default = array();

		for ( $i = 1; $i <= 3; $i++ ) {
			$default[] = array(
				/* translators: 1: item name (Tab, Item), 2: number */
				'title'   => sprintf( __( '%1$s %2$d', 'wee-builder' ), $item_label, $i ),
				'content' => __( 'Add your content here.', 'wee-builder' ),
			);
		}

		return array(
			'key'         => 'items',
			'label'       => $label,
			'type'        => 'repeater',
			'min'         => 1,
			'max'         => self::MAX_ITEMS,
			'title_key'   => 'title',
			'item_schema' => array(
				array(
					'key'     => 'title',
					'label'   => __( 'Title', 'wee-builder' ),
					'type'    => 'text',
					'default' => $item_label,
				),
				array(
					'key'     => 'content',
					'label'   => __( 'Content', 'wee-builder' ),
					'type'    => 'richtext',
					'default' => '',
				),
			),
			'default'     => $default,
		);
	}

	/**
	 * Items as `[ title (plain), html (safe) ]`, empty titles skipped.
	 *
	 * @param array<string,mixed> $node Node.
	 * @return array<int,array{title:string,html:string}>
	 */
	/**
	 * Rich text where a double line break becomes a paragraph (patch 800): <p> is not an allowed rich-text tag,
	 * so authors separate paragraphs with two <br>; the output wraps each part in <p>.
	 *
	 * @param string $content Raw item content.
	 */
	protected static function paragraphs( string $content ): string {
		$html = RichText::kses( $content );

		if ( ! preg_match( '#(<br\s*/?>\s*){2,}#i', $html ) ) {
			return $html;
		}

		$out = '';

		foreach ( (array) preg_split( '#(?:<br\s*/?>\s*){2,}#i', $html ) as $part ) {
			if ( '' !== trim( (string) $part ) ) {
				$out .= '<p>' . trim( (string) $part ) . '</p>';
			}
		}

		return $out;
	}

	protected function items( array $node ): array {
		$raw = $this->content( $node, 'items' );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $item ) {
			if ( count( $out ) >= self::MAX_ITEMS ) {
				break;
			}

			$title = is_array( $item ) && isset( $item['title'] ) && is_string( $item['title'] ) ? trim( $item['title'] ) : '';

			if ( '' === $title ) {
				continue;
			}

			$out[] = array(
				'title' => $title,
				'html'  => isset( $item['content'] ) && is_string( $item['content'] )
					? self::paragraphs( $item['content'] )
					: '',
			);
		}

		return $out;
	}

	public function placeholder( array $node ): string {
		/* translators: %s: element name */
		return sprintf( __( '%s: add an item with a title in the Content tab.', 'wee-builder' ), $this->label() );
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border' );
	}
}
