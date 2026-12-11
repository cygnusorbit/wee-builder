<?php
/**
 * Column element: one column of a container row (Avada structure
 * container -> column -> element).
 *
 * Renders `<div class="wee-column wee-column--w-<n_d>">children</div>`, plus
 * `wee-column--va-<center|end|stretch>` when the vertical alignment is not
 * the default `start`. The width itself is per-node CSS from Style\ColumnCss
 * (flex-basis that accounts for the parent container's column gap), added by
 * Render\Renderer through layout_css(); nothing is inline.
 *
 * Content:
 * - width:       fraction key from ColumnCss::WIDTHS (default 1_1);
 * - widthTablet: '' (inherit the desktop width) or a fraction key;
 * - widthMobile: '' (stack at 100% under 768px) or a fraction key;
 * - tag:         div (the only tag; kept as a field for later);
 * - verticalAlign: start|center|end|stretch (default start);
 * - spacing:     gap between the column's children, 0-200 px (default 0).
 *
 * A column holds any element or a nested container, never another column
 * (explicit_parent_only()), and only a container may hold it.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Style\ColumnCss;

defined( 'ABSPATH' ) || exit;

final class Column extends Element {

	/**
	 * Vertical alignment values.
	 *
	 * @var string[]
	 */
	public const ALIGNMENTS = array( 'start', 'center', 'end', 'stretch' );

	public function type(): string {
		return 'column';
	}

	public function label(): string {
		return __( 'Column', 'wee-builder' );
	}

	public function category(): string {
		return 'layout';
	}

	public function schema(): array {
		$widths = self::width_options();

		return array(
			array(
				'key'     => 'width',
				'label'   => __( 'Width', 'wee-builder' ),
				'type'    => 'select',
				'options' => $widths,
				'default' => '1_1',
			),
			array(
				'key'     => 'widthTablet',
				'label'   => __( 'Width on tablet', 'wee-builder' ),
				'type'    => 'select',
				'options' => array( '' => __( 'Same as desktop', 'wee-builder' ) ) + $widths,
				'default' => '',
			),
			array(
				'key'     => 'widthMobile',
				'label'   => __( 'Width on mobile', 'wee-builder' ),
				'type'    => 'select',
				'options' => array( '' => __( 'Full width (stacked)', 'wee-builder' ) ) + $widths,
				'default' => '',
			),
			array(
				'key'     => 'tag',
				'label'   => __( 'Tag', 'wee-builder' ),
				'type'    => 'select',
				'options' => array_combine( Container::TAGS, Container::TAGS ),
				'default' => 'div',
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
				'key'     => 'verticalAlign',
				'label'   => __( 'Vertical alignment', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'start'   => __( 'Top', 'wee-builder' ),
					'center'  => __( 'Middle', 'wee-builder' ),
					'end'     => __( 'Bottom', 'wee-builder' ),
					'stretch' => __( 'Stretch', 'wee-builder' ),
				),
				'default' => 'start',
			),
			array(
				'key'     => 'spacing',
				'label'   => __( 'Space between elements', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => ColumnCss::MAX_SPACING,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
		);
	}

	public function allowed_children(): ?array {
		return array( self::ANY );
	}

	public function explicit_parent_only(): bool {
		return true;
	}

	public function style_groups(): array {
		return array( 'spacing', 'background', 'border' );
	}

	public function layout_css( array $node, ?array $parent, string $selector ): string {
		$gap = ColumnCss::DEFAULT_GAP;

		if ( null !== $parent && 'container' === ( $parent['type'] ?? '' ) && is_int( $parent['content']['columnGap'] ?? null ) ) {
			$gap = $parent['content']['columnGap'];
		}

		return ColumnCss::css(
			$selector,
			array(
				'type'        => 'column',
				'width'       => $this->content( $node, 'width' ),
				'widthTablet' => $this->content( $node, 'widthTablet' ),
				'widthMobile' => $this->content( $node, 'widthMobile' ),
				'gap'         => $gap,
				'spacing'     => $this->content( $node, 'spacing' ),
			)
		);
	}

	public function render( array $node, string $children_html ): string {
		$width = ColumnCss::width( $this->content( $node, 'width' ), '1_1' );
		$align = $this->string( $node, 'verticalAlign' );
		$class = 'wee-column wee-column--w-' . $width;

		if ( in_array( $align, self::ALIGNMENTS, true ) && 'start' !== $align ) {
			$class .= ' wee-column--va-' . $align;
		}

		/* wee-patch-149 */
		$tag   = $this->string( $node, 'tag' );
		$tag   = in_array( $tag, Container::TAGS, true ) ? $tag : 'div';
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );
		$tag   = '' !== $attrs ? 'a' : $tag;

		return '<' . $tag . ' class="' . esc_attr( $class ) . '"' . $attrs . '>' . $children_html . '</' . $tag . '>';
	}

	/**
	 * Width options: key => label (`1_2` => `1/2`).
	 *
	 * @return array<string,string>
	 */
	public static function width_options(): array {
		$out = array();

		foreach ( ColumnCss::WIDTHS as $key ) {
			$out[ $key ] = str_replace( '_', '/', $key );
		}

		return $out;
	}
}
