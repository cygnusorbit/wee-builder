<?php
/**
 * Link List element (wee-patch-453): a titled list of links for footer columns, legal links or sub-navigation. Works without a WordPress menu: every link is a row you edit in the panel.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class LinkList extends WidgetBase {

	public function type(): string {
		return 'link-list';
	}

	public function label(): string {
		return __( 'Link List', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function icon(): string {
		return 'icon-list';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array(  );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'title', __( 'Title', 'wee-builder' ), 'Product' ),
			$this->f_select( 'titleTag', __( 'Title tag', 'wee-builder' ), array( 'p' => __( 'Paragraph', 'wee-builder' ), 'h2' => __( 'H2', 'wee-builder' ), 'h3' => __( 'H3', 'wee-builder' ), 'h4' => __( 'H4', 'wee-builder' ), 'h5' => __( 'H5', 'wee-builder' ), 'h6' => __( 'H6', 'wee-builder' ), 'div' => __( 'Div', 'wee-builder' ) ), 'p' ),
			$this->f_select( 'layout', __( 'Layout', 'wee-builder' ), array( 'vertical' => __( 'Stacked', 'wee-builder' ), 'inline' => __( 'In a row', 'wee-builder' ) ), 'vertical' ),
			array( 'key' => 'items', 'label' => __( 'Links', 'wee-builder' ), 'type' => 'repeater', 'min' => 1, 'max' => 40, 'title_key' => 'text', 'item_schema' => array( $this->f_text( 'text', __( 'Text', 'wee-builder' ), 'Link' ), array( 'key' => 'link', 'label' => __( 'Link', 'wee-builder' ), 'type' => 'link', 'default' => array( 'url' => '', 'target' => '', 'rel' => '' ) ) ), 'default' => array( array( 'text' => 'Overview', 'link' => array( 'url' => '#', 'target' => '', 'rel' => '' ) ), array( 'text' => 'Features', 'link' => array( 'url' => '#', 'target' => '', 'rel' => '' ) ), array( 'text' => 'Pricing', 'link' => array( 'url' => '#', 'target' => '', 'rel' => '' ) ), array( 'text' => 'Changelog', 'link' => array( 'url' => '#', 'target' => '', 'rel' => '' ) ) ) ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$rows = $this->rows( $node, 'items', 40 );

		if ( array() === $rows ) {
			return '';
		}

		$title  = $this->string( $node, 'title' );
		$tag    = $this->pick( $node, 'titleTag', array( 'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'div' ) );
		$layout = $this->pick( $node, 'layout', array( 'vertical', 'inline' ) );
		$items  = '';

		foreach ( $rows as $row ) {
			$text = $this->cell( $row, 'text' );

			if ( '' === $text ) {
				continue;
			}

			$attrs  = Markup::link_attributes( $row['link'] ?? null );
			$attrs  = '' !== $attrs ? $attrs : ' href="#"';
			$items .= '<li class="wee-links__item"><a class="wee-links__link"' . $attrs . '>' . esc_html( $text ) . '</a></li>';
		}

		if ( '' === $items ) {
			return '';
		}

		$head = '' !== $title ? '<' . $tag . ' class="wee-links__title">' . esc_html( $title ) . '</' . $tag . '>' : '';
		$aria = '' !== $title ? ' aria-label="' . esc_attr( $title ) . '"' : '';

		return '<nav class="wee-links wee-links--' . esc_attr( $layout ) . '"' . $aria . '>' . $head . '<ul class="wee-links__list">' . $items . '</ul></nav>';
	}
}
