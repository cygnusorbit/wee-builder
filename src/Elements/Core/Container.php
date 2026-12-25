<?php
/**
 * Container element: the layout row that holds columns (Avada structure
 * container -> column -> element).
 *
 * Renders `<TAG class="wee-container wee-container--boxed|full">children</TAG>`
 * where TAG is one of a fixed list of sectioning tags. A container holds only
 * columns; Model\Tree wraps any other allowed child (P0 documents put
 * elements straight into containers) into an automatic 1/1 column, so no
 * content is lost. A container with no columns is allowed.
 *
 * content.columnGap / content.rowGap (0-120 px, default 20) become the
 * node's `column-gap` / `row-gap` through Style\ColumnCss; each child
 * column's width accounts for columnGap.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Style\ColumnCss;

defined( 'ABSPATH' ) || exit;

final class Container extends Element {

	/**
	 * Allowed HTML tags.
	 *
	 * @var string[]
	 */
	public const TAGS = array( 'div', 'section', 'header', 'footer', 'main', 'article', 'aside' );

	public function type(): string {
		return 'container';
	}

	public function label(): string {
		return __( 'Container', 'wee-builder' );
	}

	public function category(): string {
		return 'layout';
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'tag',
				'label'   => __( 'Tag', 'wee-builder' ),
				'type'    => 'select',
				'options' => array_combine( self::TAGS, self::TAGS ),
				'default' => 'div',
			),
			array(
				'key'     => 'contentWidth',
				'label'   => __( 'Content width', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'boxed' => __( 'Boxed', 'wee-builder' ),
					'full'  => __( 'Full width', 'wee-builder' ),
					'bleed' => __( 'Full background, boxed content', 'wee-builder' ), // wee-patch-1259
				),
				'default' => 'boxed',
			),
			array(
				'key'     => 'columnGap',
				'label'   => __( 'Column gap', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => ColumnCss::MAX_GAP,
				'step'    => 1,
				'unit'    => 'px',
				'default' => ColumnCss::DEFAULT_GAP,
			),
			array(
				'key'     => 'rowGap',
				'label'   => __( 'Row gap', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => ColumnCss::MAX_GAP,
				'step'    => 1,
				'unit'    => 'px',
				'default' => ColumnCss::DEFAULT_GAP,
			),
			array( // wee-patch-922 (fixes 920): cards side by side, swipe/drag/arrow keys; style the current card with the "Active slide" state.
				'key'     => 'slider',
				'label'   => __( 'Scrolling slider row', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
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
		);
	}

	public function allowed_children(): ?array {
		return array( 'column' );
	}

	public function child_wrapper(): ?string {
		return 'column';
	}

	public function layout_css( array $node, ?array $parent, string $selector ): string {
		return ColumnCss::css(
			$selector,
			array(
				'type'      => 'container',
				'columnGap' => $this->content( $node, 'columnGap' ),
				'rowGap'    => $this->content( $node, 'rowGap' ),
			)
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'size', 'flex', 'background', 'border' );
	}

	public function render( array $node, string $children_html ): string {
		$tag   = $this->string( $node, 'tag' );
		$tag   = in_array( $tag, self::TAGS, true ) ? $tag : 'div';
		$width = $this->string( $node, 'contentWidth' );
		$width = in_array( $width, array( 'full', 'bleed' ), true ) ? $width : 'boxed';
		/* wee-patch-149 */
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );
		$tag   = '' !== $attrs ? 'a' : $tag;

		return '<' . $tag . ' class="wee-container wee-container--' . $width . ( true === $this->content( $node, 'slider' ) ? ' wee-slider' : '' ) . '"' . $attrs . '>' . $children_html . '</' . $tag . '>';
	}
}
