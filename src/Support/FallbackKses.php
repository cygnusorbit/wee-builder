<?php
/**
 * The small, safe SVG subset kses keeps in the post_content fallback copy
 * (P5). Document::save() stores the rendered page in post_content so the
 * text stays visible without the plugin; for users without
 * `unfiltered_html` WordPress runs kses ('post' context) on that copy, which
 * strips the inline SVG of icons (Icon, Icon Box, Social Icons, Accordion).
 * While that one update runs, this filter adds the SVG tags and
 * presentation attributes our icons use. Nothing else is affected: the live
 * page is always rendered fresh, and no script-capable SVG feature (script,
 * foreignObject, use, href, xlink:href, on* handlers, style, animate) is
 * allowed.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Support;

defined( 'ABSPATH' ) || exit;

final class FallbackKses {

	/**
	 * Attributes allowed on every SVG tag below.
	 *
	 * @var string[]
	 */
	private const ATTRS = array(
		'viewbox',
		'fill',
		'stroke',
		'stroke-width',
		'stroke-linecap',
		'stroke-linejoin',
		'd',
		'points',
		'cx',
		'cy',
		'r',
		'rx',
		'ry',
		'x',
		'y',
		'x1',
		'y1',
		'x2',
		'y2',
		'width',
		'height',
		'aria-hidden',
		'focusable',
		'class',
	);

	/**
	 * SVG tags allowed in the fallback copy.
	 *
	 * @var string[]
	 */
	public const TAGS = array( 'svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon' );

	/**
	 * The SVG allow-list: tag => attribute => true.
	 *
	 * @return array<string,array<string,bool>>
	 */
	public static function svg(): array {
		$attrs = array_fill_keys( self::ATTRS, true );

		return array_fill_keys( self::TAGS, $attrs );
	}

	/**
	 * `wp_kses_allowed_html` filter: add the SVG subset to the 'post' context.
	 *
	 * @param mixed  $tags    Allowed tags.
	 * @param string $context Context.
	 * @return mixed
	 */
	public static function allow( mixed $tags, mixed $context = '' ): mixed {
		if ( 'post' !== $context || ! is_array( $tags ) ) {
			return $tags;
		}

		foreach ( self::svg() as $tag => $attrs ) {
			$tags[ $tag ] = isset( $tags[ $tag ] ) && is_array( $tags[ $tag ] ) ? array_merge( $tags[ $tag ], $attrs ) : $attrs;
		}

		return $tags;
	}

	/**
	 * Run $callback with the SVG subset allowed, then remove it again.
	 *
	 * @param callable $callback Work (the post update).
	 * @return mixed What $callback returns.
	 */
	public static function during( callable $callback ): mixed {
		$added = false === has_filter( 'wp_kses_allowed_html', array( self::class, 'allow' ) );

		if ( $added ) {
			add_filter( 'wp_kses_allowed_html', array( self::class, 'allow' ), 10, 2 );
		}

		try {
			return $callback();
		} finally {
			if ( $added ) {
				remove_filter( 'wp_kses_allowed_html', array( self::class, 'allow' ), 10 );
			}
		}
	}
}
