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

	public function type(): string {
		return 'section-rail';
	}

	public function label(): string {
		return __( 'Section rail', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_area( 'sections', __( 'Sections (one per line: Label | #anchor)', 'wee-builder' ), "Lineup | #lineup\nPrinciples | #principles\nPricing | #pricing\nFAQ | #faq" ),
			$this->f_toggle( 'auto', __( 'Detect the sections from the page (strips titled "02 / Name")', 'wee-builder' ), false ),
			$this->f_toggle( 'fly', __( 'Section names fly to the rail (letter by letter) while scrolling', 'wee-builder' ), true ),
			$this->f_text( 'hero', __( 'Hero wordmark: anchor of the big word on the page (optional, e.g. wordmark)', 'wee-builder' ), '' ),
			$this->f_select( 'side', __( 'Side', 'wee-builder' ), array( 'right' => __( 'Right', 'wee-builder' ), 'left' => __( 'Left', 'wee-builder' ) ), 'right' ),
			$this->f_number( 'width', __( 'Rail width', 'wee-builder' ), 60, 40, 120, 'px' ),
			$this->f_toggle( 'showRuler', __( 'Show ruler', 'wee-builder' ), true ),
			$this->f_toggle( 'hideScrollbar', __( 'Hide the browser scrollbar (the ruler replaces it)', 'wee-builder' ), true ),
			$this->f_toggle( 'rulerZoom', __( 'Ruler: page-scale ticks that zoom to a full-page overview on hover (click or drag to scrub)', 'wee-builder' ), true ),
			$this->f_toggle( 'showPercent', __( 'Show percent counter', 'wee-builder' ), true ),
			$this->f_toggle( 'showTitle', __( 'Show section title', 'wee-builder' ), true ),
			array( 'key' => 'lineColor', 'label' => __( 'Ruler line colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'accentColor', 'label' => __( 'Marker and percent colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'activeColor', 'label' => __( 'Hover and active name colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
		);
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
		$hero    = 1 === preg_match( '/^[A-Za-z][A-Za-z0-9_\-:.]*$/', $hero ) ? $hero : '';

		$html = '<aside class="wee-rail wee-rail--' . $side . ( $zoom ? ' wee-rail--zoom' : '' ) . ( $fly ? ' wee-rail--fly' : '' ) . '" data-wee-rail' . ( $auto ? ' data-wee-auto' : '' ) . ( $fly ? ' data-wee-fly' : '' ) . ( $fly && '' !== $hero ? ' data-wee-hero="' . esc_attr( $hero ) . '"' : '' ) . ( $zoom ? ' data-wee-ruler-zoom' : '' ) . ( $hide_sb ? ' data-wee-hide-sb' : '' ) . ' style="' . esc_attr( $vars ) . '" aria-label="' . esc_attr__( 'Page sections', 'wee-builder' ) . '">';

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
