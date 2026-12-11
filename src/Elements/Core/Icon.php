<?php
/**
 * Icon element: an inline SVG from a fixed icon set,
 * `<span class="wee-icon"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" ...>...</svg></span>`.
 *
 * The SVG shapes come from the constant ICONS map below, never from user
 * input; an unknown slug renders an empty span. ICONS mirrors
 * src/editor/icons/lucide.js (the Jest test lucide.test.js keeps both in step).
 * Shapes are from Lucide (https://lucide.dev), ISC licence, see
 * LICENSE-lucide.txt in the plugin root.
 *
 * The size (px) becomes the node's font-size; the SVG is 1em square
 * (assets/frontend.css).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Icon extends Element {

	/**
	 * Slug => inner SVG markup (geometry only).
	 *
	 * @var array<string,string>
	 */
	public const ICONS = array(
		'arrow-down'    => '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
		'arrow-left'    => '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
		'arrow-right'   => '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
		'arrow-up'      => '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
		'calendar'      => '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
		'check'         => '<path d="M20 6 9 17l-5-5"/>',
		'chevron-down'  => '<path d="m6 9 6 6 6-6"/>',
		'chevron-left'  => '<path d="m15 18-6-6 6-6"/>',
		'chevron-right' => '<path d="m9 18 6-6-6-6"/>',
		'chevron-up'    => '<path d="m18 15-6-6-6 6"/>',
		'circle'        => '<circle cx="12" cy="12" r="10"/>',
		'clock'         => '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
		'download'      => '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
		'external-link' => '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
		'heart'         => '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
		'home'          => '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
		'info'          => '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
		'mail'          => '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
		'map-pin'       => '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
		'menu'          => '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>',
		'minus'         => '<path d="M5 12h14"/>',
		'plus'          => '<path d="M5 12h14"/><path d="M12 5v14"/>',
		'search'        => '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		'square'        => '<rect width="18" height="18" x="3" y="3" rx="2"/>',
		'star'          => '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
		'user'          => '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
		'x'             => '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
	);

	/**
	 * Opening SVG tag shared by every icon.
	 */
	private const SVG_OPEN = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';

	public function type(): string {
		return 'icon';
	}

	public function label(): string {
		return __( 'Icon', 'wee-builder' );
	}

	public function category(): string {
		return 'media';
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'slug',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => 'star',
			),
			array(
				'key'     => 'size',
				'label'   => __( 'Size', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 8,
				'max'     => 512,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 24,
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

	public function style_groups(): array {
		return array( 'spacing', 'color', 'align' );
	}

	public function computed_style( array $node ): array {
		$size = $this->content( $node, 'size' );

		if ( ! is_int( $size ) || $size < 8 || $size > 512 ) {
			return array();
		}

		return array( 'desktop' => array( 'fontSize' => $size . 'px' ) );
	}

	public function render( array $node, string $children_html ): string {
		/* wee-patch-149 */
		$svg   = self::svg( $this->string( $node, 'slug' ) );
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );

		return '<span class="wee-icon">' . ( '' !== $attrs ? '<a' . $attrs . '>' . $svg . '</a>' : $svg ) . '</span>';
	}

	/**
	 * The full SVG for a slug ('' for an unknown slug). Shared by other
	 * elements (icon box, social icons).
	 */
	public static function svg( string $slug ): string {
		return isset( self::ICONS[ $slug ] ) ? self::SVG_OPEN . self::ICONS[ $slug ] . '</svg>' : '';
	}

	/**
	 * Wrap inner SVG geometry in the shared SVG tag.
	 *
	 * @param string $geometry Trusted inner markup (constant maps only).
	 */
	public static function wrap_svg( string $geometry ): string {
		return self::SVG_OPEN . $geometry . '</svg>';
	}
}
