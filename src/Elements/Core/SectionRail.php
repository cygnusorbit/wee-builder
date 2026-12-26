<?php
/**
 * Section rail: a fixed side ruler (0-100 with ticks), the page sections as anchor links that
 * light up while their section is in view, a percent counter and the current section title
 * (assets/motion.js). Patch 339.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class SectionRail extends WidgetBase {

	/**
	 * Set once a rail was rendered in this request (the site-wide Extras rail then stays out).
	 */
	public static bool $rendered = false;

	// wee-patch-1364: the sample list older rails were saved with; it does not count as typed by the user.
	public const SAMPLE = "Lineup | #lineup\nPrinciples | #principles\nPricing | #pricing\nFAQ | #faq";

	public function type(): string {
		return 'section-rail';
	}

	public function label(): string {
		return __( 'Section rail', 'wee-builder' );
	}

	public function schema(): array {
		$style = static function ( array $field ): array {
			$field['tab'] = 'style';

			return $field;
		};
		$color = static function ( string $key, string $label ): array {
			return array( 'key' => $key, 'label' => $label, 'type' => 'color', 'default' => '' );
		};
		$fonts = class_exists( '\\WeeBuilder\\Extras\\Settings' ) ? \WeeBuilder\Extras\Settings::fonts() : array( '' => __( 'Default', 'wee-builder' ) );

		// wee-patch-1365: same settings and order as WeellooW > Extras > Section rail.
		return array(
			$this->f_toggle( 'showPercent', __( 'Show the percent counter', 'wee-builder' ), true ),
			$this->f_toggle( 'showTitle', __( 'Show the current section title', 'wee-builder' ), true ),
			$this->f_toggle( 'auto', __( 'Detect the sections from the page (strips titled "02 / Name")', 'wee-builder' ), false ),
			$this->f_area( 'sections', __( 'Sections (one per line: Label | #anchor). Empty uses the elements marked "Show in section rail".', 'wee-builder' ), '' ),
			$style( $this->f_number( 'width', __( 'Rail width', 'wee-builder' ), 60, 40, 120, 'px' ) ),
			$style( $color( 'lineColor', __( 'Ruler line color', 'wee-builder' ) ) ),
			$style( $color( 'accentColor', __( 'Marker and percent color', 'wee-builder' ) ) ),
			$style( $color( 'activeColor', __( 'Hover and active name color', 'wee-builder' ) ) ),
			$style( $this->f_select( 'fontFamily', __( 'Font', 'wee-builder' ), $fonts, '' ) ),
			$style( $this->f_text( 'fontSize', __( 'Font size (px, empty = global)', 'wee-builder' ), '' ) ),
			$style( $this->f_select( 'fontWeight', __( 'Font weight', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), '300' => 'Light 300', '400' => 'Regular 400', '500' => 'Medium 500', '600' => 'Semibold 600', '700' => 'Bold 700', '800' => 'Extra bold 800' ), '' ) ),
			$style( $this->f_text( 'letterSpacing', __( 'Letter spacing (hundredths of an em, empty = global)', 'wee-builder' ), '' ) ),
			$style( $this->f_select( 'textCase', __( 'Text case', 'wee-builder' ), array( '' => __( 'Default (uppercase)', 'wee-builder' ), 'uppercase' => __( 'Uppercase', 'wee-builder' ), 'none' => __( 'As typed', 'wee-builder' ), 'capitalize' => __( 'Capitalize', 'wee-builder' ) ), '' ) ),
			$this->f_toggle( 'showRuler', __( 'Show the ruler', 'wee-builder' ), true ),
			$style( $this->f_select( 'side', __( 'Ruler position', 'wee-builder' ), array( 'right' => __( 'Right side of the screen', 'wee-builder' ), 'left' => __( 'Left side of the screen', 'wee-builder' ) ), 'right' ) ),
			$this->f_toggle( 'rulerZoom', __( 'Zoom to a full-page overview on hover', 'wee-builder' ), true ),
			$this->f_toggle( 'hideScrollbar', __( 'Hide the browser scrollbar', 'wee-builder' ), true ),
			$this->f_toggle( 'fly', __( 'Flying text', 'wee-builder' ), true ),
			$this->f_toggle( 'heroFlight', __( 'Hero wordmark flight', 'wee-builder' ), true ),
			$this->f_text( 'hero', __( 'Hero word anchor (the CSS ID of the big word, for example wordmark)', 'wee-builder' ), '' ),
		);
	}

	/**
	 * The element's own text style, as inline CSS declarations ('' = follow Extras and the global fonts).
	 */
	private function text_vars( array $node ): string {
		$out    = '';
		$font   = $this->string( $node, 'fontFamily' );
		$size   = trim( $this->string( $node, 'fontSize' ) );
		$weight = $this->string( $node, 'fontWeight' );
		$space  = trim( $this->string( $node, 'letterSpacing' ) );
		$case   = $this->string( $node, 'textCase' );

		if ( 1 === preg_match( '/^[a-z0-9_-]+$/i', $font ) ) {
			$out .= ';font-family:var(--wee-font-' . $font . ')';
		}
		if ( is_numeric( $size ) ) {
			$out .= ';font-size:' . max( 8, min( 40, (int) $size ) ) . 'px';
		}
		if ( in_array( $weight, array( '300', '400', '500', '600', '700', '800' ), true ) ) {
			$out .= ';font-weight:' . $weight;
		}
		if ( is_numeric( $space ) ) {
			$out .= ';letter-spacing:' . ( max( -5, min( 50, (int) $space ) ) / 100 ) . 'em';
		}
		if ( in_array( $case, array( 'uppercase', 'none', 'capitalize' ), true ) ) {
			$out .= ';text-transform:' . $case;
		}

		return $out;
	}

	public function scripts(): array {
		return array( Assets::MOTION );
	}

	/**
	 * "Label | #anchor" lines. Only same-page anchors are kept.
	 *
	 * @return array<int,array{0:string,1:string}>
	 */
	private function parse( string $raw ): array {
		$out = array();

		foreach ( preg_split( '/\R/', $raw ) ?: array() as $line ) {
			$parts = array_map( 'trim', explode( '|', $line, 2 ) );

			if ( 2 !== count( $parts ) || '' === $parts[0] || 1 !== preg_match( '/^#[A-Za-z][A-Za-z0-9_\-:.]*$/', $parts[1] ) ) {
				continue;
			}

			$out[] = array( mb_substr( $parts[0], 0, 40 ), $parts[1] );

			if ( count( $out ) >= 12 ) {
				break;
			}
		}

		return $out;
	}

	/**
	 * One colour setting as a custom property for the rail's inline style ('' when unset or not a plain colour).
	 */
	private function colour_var( array $node, string $key, string $prop ): string {
		$value = trim( $this->string( $node, $key ) );

		return '' !== $value && 1 === preg_match( '/^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([0-9., %\/]+\)|var\(--[a-z0-9-]+\))$/i', $value ) ? ';' . $prop . ':' . $value : '';
	}

	public function render( array $node, string $children_html ): string {
		self::$rendered = true;
		$list          = trim( str_replace( "\r", '', $this->string( $node, 'sections' ) ) );
		$typed         = '' !== $list && self::SAMPLE !== $list; // wee-patch-1364
		$node          = \WeeBuilder\Extras\Site::override( $node ); // wee-patch-420
		$side    = $this->pick( $node, 'side', array( 'right', 'left' ) );
		$width   = $this->int( $node, 'width', 60, 40, 120 );
		$ruler   = $this->flag( $node, 'showRuler' );
		$zoom    = $ruler && $this->flag( $node, 'rulerZoom' );
		$hide_sb = $ruler && $this->flag( $node, 'hideScrollbar' );
		$percent = $this->flag( $node, 'showPercent' );
		$title   = $this->flag( $node, 'showTitle' );
		$items   = $this->parse( $this->string( $node, 'sections' ) );
		$fly     = $this->flag( $node, 'fly' );
		$auto    = $this->flag( $node, 'auto' );
		$vars    = '--wee-rail-w:' . $width . 'px' . $this->colour_var( $node, 'lineColor', '--wee-rail-line' ) . $this->colour_var( $node, 'accentColor', '--wee-rail-accent' ) . $this->colour_var( $node, 'activeColor', '--wee-rail-active' );
		$hero    = ltrim( trim( $this->string( $node, 'hero' ) ), '#' );
		$hero    = $this->flag( $node, 'heroFlight' ) && 1 === preg_match( '/^[A-Za-z][A-Za-z0-9_\-:.]*$/', $hero ) ? $hero : '';

		$html = '<aside class="wee-rail wee-rail--' . $side . ( $zoom ? ' wee-rail--zoom' : '' ) . ( $fly ? ' wee-rail--fly' : '' ) . '" data-wee-rail' . ( $typed ? ' data-wee-typed' : '' ) . ( $auto ? ' data-wee-auto' : '' ) . ( $fly ? ' data-wee-fly' : '' ) . ( $fly && '' !== $hero ? ' data-wee-hero="' . esc_attr( $hero ) . '"' : '' ) . ( $zoom ? ' data-wee-ruler-zoom' : '' ) . ( $hide_sb ? ' data-wee-hide-sb' : '' ) . ' style="' . esc_attr( $vars . $this->text_vars( $node ) ) . '" aria-label="' . esc_attr__( 'Page sections', 'wee-builder' ) . '">';

		if ( $ruler ) {
			$html .= '<div class="wee-rail__ruler" aria-hidden="true"><div class="wee-rail__ticks"></div>';
			for ( $n = 0; $n <= 100; $n += 10 ) {
				$html .= '<span class="wee-rail__num" style="top:' . $n . '%">' . $n . '</span>';
			}
			$html .= '<div class="wee-rail__thumb" data-wee-rail-thumb></div></div>';
		}

		if ( $auto && ! $items ) {
			$html .= '<nav class="wee-rail__nav" aria-label="' . esc_attr__( 'Jump to section', 'wee-builder' ) . '"></nav>';
		}

		if ( $items ) {
			$html .= '<nav class="wee-rail__nav" aria-label="' . esc_attr__( 'Jump to section', 'wee-builder' ) . '">';
			foreach ( $items as $item ) {
				$html .= '<a class="wee-rail__link" href="' . esc_attr( $item[1] ) . '" data-wee-rail-link>' . esc_html( $item[0] ) . '</a>';
			}
			$html .= '</nav>';
		}

		if ( $percent ) {
			$html .= '<div class="wee-rail__pct" aria-hidden="true"><span data-wee-rail-pct>0</span>%</div>';
		}

		if ( $title ) {
			$html .= '<div class="wee-rail__title" data-wee-rail-title aria-hidden="true"></div>';
		}

		$html .= '</aside>';

		return empty( $node['_extras'] ) ? $html : preg_replace( '/^<aside class="wee-rail /', '<aside data-wee-extras class="wee-rail ', $html, 1 );
	}
}
