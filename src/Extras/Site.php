<?php
/**
 * Extras on the front end: the section rail (ruler, flying section names, hero wordmark flight)
 * on every page, from the Extras screen settings. Uses the Section rail element, so it looks and
 * behaves exactly like the one placed in the builder. Skipped when the page has its own rail. Patch 417.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Extras;

use WeeBuilder\Assets;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Frontend;
use WeeBuilder\Style\GlobalStyles;

defined( 'ABSPATH' ) || exit;

final class Site {

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_action( 'wp_enqueue_scripts', array( self::class, 'enqueue' ) );
		add_action( 'wp_footer', array( self::class, 'print_rail' ), 5 );
	}

	/** The settings for the page being viewed: its Page Options over the global ones. wee-patch-1407 */
	public static function settings(): array {
		$s = Settings::get();

		if ( is_admin() || ! is_singular() || ! class_exists( '\\WeeCore\\Options\\PageOptions' ) ) {
			return $s;
		}

		$o = \WeeCore\Options\PageOptions::current();

		foreach ( array( 'side', 'width', 'sections', 'line_color', 'accent_color', 'active_color', 'hero_anchor', 'font', 'font_size', 'font_weight', 'letter_spacing', 'text_case' ) as $key ) {
			if ( '' !== (string) ( $o[ 'rail_' . $key ] ?? '' ) ) {
				$s[ $key ] = $o[ 'rail_' . $key ];
			}
		}

		foreach ( array( 'percent', 'title', 'auto', 'ruler', 'ruler_zoom', 'hide_scrollbar', 'fly', 'hero' ) as $key ) {
			if ( '' !== (string) ( $o[ 'rail_' . $key ] ?? '' ) ) {
				$s[ $key ] = 'yes' === $o[ 'rail_' . $key ];
			}
		}

		$s    = Settings::sanitize( $s );
		$mode = (string) ( $o['rail'] ?? '' );

		if ( 'yes' === $mode ) {
			// Turned on for this page only: find the strips, as the page switch always did.
			if ( ! $s['rail'] && '' === (string) ( $o['rail_auto'] ?? '' ) && '' === trim( (string) $s['sections'] ) ) {
				$s['auto'] = true;
			}
			$s['rail']  = true;
			$s['scope'] = 'all';
		} elseif ( 'no' === $mode ) {
			$s['rail'] = false;
		}

		return $s;
	}

	private static function in_scope( array $s ): bool {
		if ( is_admin() || is_feed() || is_embed() || is_customize_preview() ) {
			return false;
		}

		return ! ( 'front' === $s['scope'] && ! is_front_page() );
	}

	/**
	 * The Extras rail is added to the page (master switch on).
	 *
	 * @param array<string,mixed> $s Settings.
	 */
	private static function active( array $s ): bool {
		return ! empty( $s['rail'] ) && self::in_scope( $s ) && (bool) apply_filters( 'wee_builder_extras_rail', true );
	}

	/** The global rail is added to this page. wee-patch-1405 */
	public static function adds_rail(): bool {
		return self::active( self::settings() );
	}

	/**
	 * The Extras settings apply to a Section rail placed on the page: once the Extras screen was saved,
	 * whether or not the master switch is on.
	 *
	 * @param array<string,mixed> $s Settings.
	 */
	private static function overrides( array $s ): bool {
		return ! empty( $s['override'] ) && false !== get_option( Settings::OPTION, false ) && self::in_scope( $s );
	}

	/**
	 * Section rail element content from the Extras settings.
	 *
	 * @param array<string,mixed> $s Settings.
	 * @return array<string,mixed>
	 */
	public static function node( array $s ): array {
		return array(
			'content' => array(
				'sections'      => (string) $s['sections'],
				'auto'          => ! empty( $s['auto'] ),
				'fly'           => ! empty( $s['fly'] ),
				'hero'          => ! empty( $s['fly'] ) && ! empty( $s['hero'] ) ? (string) $s['hero_anchor'] : '',
				'side'          => (string) $s['side'],
				'width'         => (int) $s['width'],
				'showRuler'     => ! empty( $s['ruler'] ),
				'hideScrollbar' => ! empty( $s['hide_scrollbar'] ),
				'rulerZoom'     => ! empty( $s['ruler_zoom'] ),
				'showPercent'   => ! empty( $s['percent'] ),
				'showTitle'     => ! empty( $s['title'] ),
				'lineColor'     => (string) $s['line_color'],
				'accentColor'   => (string) $s['accent_color'],
				'activeColor'   => (string) $s['active_color'],
			),
		);
	}

	/**
	 * A Section rail element placed on a page: while the Extras rail is on, the Extras settings win over
	 * the element's own (sections list and colours only when Extras has one). Returns the node unchanged otherwise.
	 *
	 * @param array<string,mixed> $node Element node.
	 * @return array<string,mixed>
	 */
	public static function override( array $node ): array {
		$s = self::settings();

		if ( ! self::overrides( $s ) ) {
			return $node;
		}

		$content = self::node( $s )['content'];

		if ( '' === trim( (string) $content['sections'] ) && empty( $content['auto'] ) ) {
			unset( $content['sections'], $content['auto'] );
		}

		foreach ( array( 'lineColor', 'accentColor', 'activeColor' ) as $key ) {
			if ( '' === $content[ $key ] ) {
				unset( $content[ $key ] );
			}
		}

		// wee-patch-1364: what is set on the element wins; Extras fills the settings left at their default.
		$element = Registry::instance()->get( 'section-rail' );
		$own     = isset( $node['content'] ) && is_array( $node['content'] ) ? $node['content'] : array();

		foreach ( $element ? $element->content_defaults() : array() as $key => $default ) {
			if ( ! array_key_exists( $key, $own ) || $own[ $key ] === $default ) {
				continue;
			}

			if ( 'sections' === $key && \WeeBuilder\Elements\Core\SectionRail::SAMPLE === trim( str_replace( "\r", '', (string) $own[ $key ] ) ) ) {
				continue;
			}

			unset( $content[ $key ] );
		}

		$node['content']  = array_merge( isset( $node['content'] ) && is_array( $node['content'] ) ? $node['content'] : array(), $content );
		$node['_extras'] = true;

		return $node;
	}

	public static function enqueue(): void {
		$on = self::settings();

		if ( ! self::active( $on ) && ! self::overrides( $on ) ) {
			return;
		}

		Frontend::register_style();
		wp_enqueue_style( Frontend::HANDLE );
		$s   = self::settings();
		$css = GlobalStyles::css() . Settings::text_css( $s );

		// wee-patch-1358, 1364: a rail that keeps the scrollbar keeps it.
		$own = is_singular() && false !== strpos( (string) get_post_meta( get_queried_object_id(), '_wee_data', true ), '"hideScrollbar":false' );

		if ( ! $own && ! empty( $s['ruler'] ) && ! empty( $s['hide_scrollbar'] ) && ( self::active( $s ) || self::overrides( $s ) ) ) {
			$css .= 'html{scrollbar-width:none}html::-webkit-scrollbar{width:0;height:0;display:none}';
		}

		wp_add_inline_style( Frontend::HANDLE, $css );
		Assets::register();

		if ( self::active( $on ) && wp_script_is( Assets::MOTION, 'registered' ) ) {
			wp_enqueue_script( Assets::MOTION );
		}
	}

	public static function print_rail(): void {
		$s = self::settings();

		if ( ! self::active( $s ) || \WeeBuilder\Elements\Core\SectionRail::$rendered ) {
			return;
		}

		$element = Registry::instance()->get( 'section-rail' );

		if ( null === $element ) {
			return;
		}

		echo str_replace( '<aside class="wee-rail ', '<aside data-wee-extras class="wee-rail ', $element->render( self::node( $s ), '' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the element escapes its own output.
	}
}
