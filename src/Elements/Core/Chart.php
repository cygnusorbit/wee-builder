<?php
/**
 * Chart element (Avada parity, patch 296): bar, horizontal bar, line, area, pie and doughnut
 * charts drawn as SVG on the server (no chart library, works without JavaScript).
 * Legend position, tooltips, background, axis text and grid colours come from
 * WeellooW Options > Builder Elements > Chart.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Chart extends WidgetBase {

	private const PALETTE = array( '#2563eb', '#db2777', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#dc2626', '#65a30d' );

	public function type(): string {
		return 'chart';
	}

	public function label(): string {
		return __( 'Chart', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Chart', 'wee-builder' ) => array(
					'chartType' => array( 1, __( 'Type', 'wee-builder' ) ),
					'title' => array( 1, '' ),
					'labels' => array( 1, __( 'Labels', 'wee-builder' ) ),
					'datasets' => array( 1, '' ),
				),
				__( 'Legend', 'wee-builder' ) => array(
					'legend' => array( 1, __( 'Position', 'wee-builder' ) ),
					'tooltips' => array( 1, __( 'Tooltips', 'wee-builder' ) ),
				),
				__( 'Size', 'wee-builder' ) => array(
					'height' => array( 1, '' ),
				),
			),
			array(
				'labels' => __( 'Comma separated.', 'wee-builder' ),
			),
			array(),
		);
	}

	protected function raw_schema(): array {
		return array(
			$this->f_select(
				'chartType',
				__( 'Chart type', 'wee-builder' ),
				array(
					'bar'      => __( 'Bar', 'wee-builder' ),
					'hbar'     => __( 'Horizontal bar', 'wee-builder' ),
					'line'     => __( 'Line', 'wee-builder' ),
					'area'     => __( 'Area', 'wee-builder' ),
					'pie'      => __( 'Pie', 'wee-builder' ),
					'doughnut' => __( 'Doughnut', 'wee-builder' ),
				),
				'bar'
			),
			$this->f_text( 'title', __( 'Title', 'wee-builder' ), '' ),
			$this->f_text( 'labels', __( 'Labels (comma separated)', 'wee-builder' ), 'Jan, Feb, Mar, Apr, May' ),
			array(
				'key'         => 'datasets',
				'label'       => __( 'Data sets', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => 8,
				'title_key'   => 'label',
				'item_schema' => array(
					array(
						'key'     => 'label',
						'label'   => __( 'Name', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
					array(
						'key'     => 'values',
						'label'   => __( 'Values (comma separated)', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
					array(
						'key'     => 'color',
						'label'   => __( 'Colour', 'wee-builder' ),
						'type'    => 'color',
						'default' => '',
					),
				),
				'default'     => array(
					array(
						'label'  => __( 'Sales', 'wee-builder' ),
						'values' => '12, 19, 9, 15, 22',
						'color'  => '',
					),
				),
			),
			$this->f_select(
				'legend',
				__( 'Legend position', 'wee-builder' ),
				array(
					'top'    => __( 'Top', 'wee-builder' ),
					'right'  => __( 'Right', 'wee-builder' ),
					'bottom' => __( 'Bottom', 'wee-builder' ),
					'left'   => __( 'Left', 'wee-builder' ),
					'off'    => __( 'Off', 'wee-builder' ),
				),
				'top'
			),
			$this->f_toggle( 'tooltips', __( 'Show tooltips', 'wee-builder' ), true ),
			$this->f_number( 'height', __( 'Height', 'wee-builder' ), 320, 150, 900, 'px' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$labels = array_values( array_filter( array_map( 'trim', explode( ',', $this->string( $node, 'labels' ) ) ), 'strlen' ) );
		$sets   = array();

		foreach ( $this->rows( $node, 'datasets', 8 ) as $i => $row ) {
			$values = array_map( 'floatval', array_filter( array_map( 'trim', explode( ',', $this->cell( $row, 'values' ) ) ), 'is_numeric' ) );

			if ( array() === $values ) {
				continue;
			}

			$color  = $this->cell( $row, 'color' );
			$sets[] = array(
				'label'  => $this->cell( $row, 'label' ),
				'values' => $values,
				'color'  => preg_match( '/^#[0-9a-f]{3,8}$|^rgba?\([\d.,\s%]+\)$/i', $color ) ? $color : self::PALETTE[ $i % count( self::PALETTE ) ],
			);
		}

		if ( array() === $sets ) {
			return '';
		}

		$type   = $this->pick( $node, 'chartType', array( 'bar', 'hbar', 'line', 'area', 'pie', 'doughnut' ) );
		$tips   = $this->flag( $node, 'tooltips' );
		$legend = $this->pick( $node, 'legend', array( 'top', 'right', 'bottom', 'left', 'off' ) );
		$title  = $this->string( $node, 'title' );
		$count  = max( count( $labels ), max( array_map( static fn( $s ) => count( $s['values'] ), $sets ) ) );

		for ( $i = count( $labels ); $i < $count; $i++ ) {
			$labels[] = (string) ( $i + 1 );
		}

		$round = in_array( $type, array( 'pie', 'doughnut' ), true );
		$svg   = $round ? self::round( $sets[0], $labels, $type, $tips ) : self::axes( $sets, $labels, $type, $tips );
		$keys  = '';

		if ( 'off' !== $legend ) {
			$items = $round ? array_map( fn( $l, $i ) => array( $l, self::PALETTE[ $i % count( self::PALETTE ) ] ), array_slice( $labels, 0, count( $sets[0]['values'] ) ), array_keys( array_slice( $labels, 0, count( $sets[0]['values'] ) ) ) ) : array_map( static fn( $s ) => array( $s['label'], $s['color'] ), $sets );

			foreach ( $items as $item ) {
				$keys .= '<li class="wee-chart__key"><span class="wee-chart__swatch" style="background:' . esc_attr( $item[1] ) . '"></span>' . esc_html( $item[0] ) . '</li>';
			}

			$keys = '<ul class="wee-chart__legend">' . $keys . '</ul>';
		}

		return '<figure class="wee-chart wee-chart--legend-' . $legend . '">'
			. ( '' !== $title ? '<figcaption class="wee-chart__title">' . esc_html( $title ) . '</figcaption>' : '' )
			. '<div class="wee-chart__body">' . $keys . '<div class="wee-chart__plot" style="max-height:' . $this->int( $node, 'height', 320, 150, 900 ) . 'px">' . $svg . '</div></div></figure>';
	}

	/** Bars, horizontal bars, lines and areas on a value axis. */
	private static function axes( array $sets, array $labels, string $type, bool $tips ): string {
		$max = 0.0;
		$min = 0.0;

		foreach ( $sets as $s ) {
			$max = max( $max, max( $s['values'] ) );
			$min = min( $min, min( $s['values'] ) );
		}

		$step  = self::nice( ( $max - $min ) / 5 );
		$top   = $step * ceil( $max / $step );
		$bot   = $step * floor( $min / $step );
		$range = max( $top - $bot, 1e-9 );
		$w     = 600;
		$h     = 320;
		$l     = 'hbar' === $type ? 80 : 44;
		$r     = 12;
		$t     = 12;
		$b     = 30;
		$pw    = $w - $l - $r;
		$ph    = $h - $t - $b;
		$n     = count( $labels );
		$out   = '';

		// Grid and value labels.
		for ( $v = $bot; $v <= $top + $step / 2; $v += $step ) {
			$p = ( $v - $bot ) / $range;

			if ( 'hbar' === $type ) {
				$x    = $l + $p * $pw;
				$out .= '<line class="wee-chart__grid" x1="' . round( $x, 1 ) . '" y1="' . $t . '" x2="' . round( $x, 1 ) . '" y2="' . ( $t + $ph ) . '"/><text class="wee-chart__axis" x="' . round( $x, 1 ) . '" y="' . ( $h - 10 ) . '" text-anchor="middle">' . esc_html( self::fmt( $v ) ) . '</text>';
			} else {
				$y    = $t + $ph - $p * $ph;
				$out .= '<line class="wee-chart__grid" x1="' . $l . '" y1="' . round( $y, 1 ) . '" x2="' . ( $l + $pw ) . '" y2="' . round( $y, 1 ) . '"/><text class="wee-chart__axis" x="' . ( $l - 6 ) . '" y="' . round( $y + 4, 1 ) . '" text-anchor="end">' . esc_html( self::fmt( $v ) ) . '</text>';
			}
		}

		$zero = ( 0 - $bot ) / $range;
		$band = ( 'hbar' === $type ? $ph : $pw ) / max( $n, 1 );

		foreach ( $labels as $i => $label ) {
			$out .= 'hbar' === $type
				? '<text class="wee-chart__axis" x="' . ( $l - 6 ) . '" y="' . round( $t + $band * ( $i + .5 ) + 4, 1 ) . '" text-anchor="end">' . esc_html( $label ) . '</text>'
				: '<text class="wee-chart__axis" x="' . round( $l + ( in_array( $type, array( 'line', 'area' ), true ) && $n > 1 ? $pw * $i / ( $n - 1 ) : $band * ( $i + .5 ) ), 1 ) . '" y="' . ( $h - 10 ) . '" text-anchor="middle">' . esc_html( $label ) . '</text>';
		}

		if ( in_array( $type, array( 'bar', 'hbar' ), true ) ) {
			$k   = count( $sets );
			$bw  = $band * .7 / $k;

			foreach ( $sets as $si => $s ) {
				foreach ( $s['values'] as $i => $val ) {
					$p0  = min( $zero, ( $val - $bot ) / $range );
					$p1  = max( $zero, ( $val - $bot ) / $range );
					$tip = $tips ? '<title>' . esc_html( ( '' !== $s['label'] ? $s['label'] . ' - ' : '' ) . $labels[ $i ] . ': ' . self::fmt( $val ) ) . '</title>' : '';
					$off = $band * ( $i + .15 ) + $bw * $si;

					$out .= 'hbar' === $type
						? '<rect class="wee-chart__bar" x="' . round( $l + $p0 * $pw, 1 ) . '" y="' . round( $t + $off, 1 ) . '" width="' . round( ( $p1 - $p0 ) * $pw, 1 ) . '" height="' . round( $bw, 1 ) . '" fill="' . esc_attr( $s['color'] ) . '">' . $tip . '</rect>'
						: '<rect class="wee-chart__bar" x="' . round( $l + $off, 1 ) . '" y="' . round( $t + $ph - $p1 * $ph, 1 ) . '" width="' . round( $bw, 1 ) . '" height="' . round( ( $p1 - $p0 ) * $ph, 1 ) . '" fill="' . esc_attr( $s['color'] ) . '">' . $tip . '</rect>';
				}
			}
		} else {
			foreach ( $sets as $s ) {
				$pts = array();

				foreach ( $s['values'] as $i => $val ) {
					$pts[] = array( round( $l + ( $n > 1 ? $pw * $i / ( $n - 1 ) : $pw / 2 ), 1 ), round( $t + $ph - ( $val - $bot ) / $range * $ph, 1 ), $i, $val );
				}

				$line = implode( ' ', array_map( static fn( $p ) => $p[0] . ',' . $p[1], $pts ) );

				if ( 'area' === $type ) {
					$base = round( $t + $ph - $zero * $ph, 1 );
					$out .= '<polygon class="wee-chart__area" points="' . $pts[0][0] . ',' . $base . ' ' . $line . ' ' . end( $pts )[0] . ',' . $base . '" fill="' . esc_attr( $s['color'] ) . '"/>';
				}

				$out .= '<polyline class="wee-chart__line" points="' . $line . '" stroke="' . esc_attr( $s['color'] ) . '"/>';

				foreach ( $pts as $p ) {
					$out .= '<circle class="wee-chart__dot" cx="' . $p[0] . '" cy="' . $p[1] . '" r="4" fill="' . esc_attr( $s['color'] ) . '">' . ( $tips ? '<title>' . esc_html( ( '' !== $s['label'] ? $s['label'] . ' - ' : '' ) . $labels[ $p[2] ] . ': ' . self::fmt( $p[3] ) ) . '</title>' : '' ) . '</circle>';
				}
			}
		}

		return '<svg class="wee-chart__svg" viewBox="0 0 ' . $w . ' ' . $h . '" preserveAspectRatio="xMidYMid meet" role="img">' . $out . '</svg>';
	}

	/** Pie and doughnut from the first data set. */
	private static function round( array $set, array $labels, string $type, bool $tips ): string {
		$vals  = array_map( static fn( $v ) => max( 0.0, $v ), $set['values'] );
		$total = array_sum( $vals );

		if ( $total <= 0 ) {
			return '';
		}

		$out = '';
		$a   = -M_PI / 2;

		foreach ( $vals as $i => $v ) {
			$sweep = $v / $total * 2 * M_PI;
			$b     = $a + $sweep;
			$color = self::PALETTE[ $i % count( self::PALETTE ) ];
			$tip   = $tips ? '<title>' . esc_html( ( $labels[ $i ] ?? '' ) . ': ' . self::fmt( $set['values'][ $i ] ) . ' (' . round( $v / $total * 100, 1 ) . '%)' ) . '</title>' : '';

			if ( $sweep >= 2 * M_PI - 1e-6 ) {
				$out .= '<circle class="wee-chart__slice" cx="100" cy="100" r="90" fill="' . $color . '">' . $tip . '</circle>';
			} else {
				$out .= '<path class="wee-chart__slice" d="M100 100L' . round( 100 + 90 * cos( $a ), 2 ) . ' ' . round( 100 + 90 * sin( $a ), 2 ) . 'A90 90 0 ' . ( $sweep > M_PI ? 1 : 0 ) . ' 1 ' . round( 100 + 90 * cos( $b ), 2 ) . ' ' . round( 100 + 90 * sin( $b ), 2 ) . 'Z" fill="' . $color . '">' . $tip . '</path>';
			}

			$a = $b;
		}

		$hole = 'doughnut' === $type ? '<circle class="wee-chart__hole" cx="100" cy="100" r="50"/>' : '';

		return '<svg class="wee-chart__svg wee-chart__svg--round" viewBox="0 0 200 200" role="img">' . $out . $hole . '</svg>';
	}

	private static function nice( float $raw ): float {
		if ( $raw <= 0 ) {
			return 1.0;
		}

		$mag  = 10 ** floor( log10( $raw ) );
		$norm = $raw / $mag;

		return ( $norm <= 1 ? 1 : ( $norm <= 2 ? 2 : ( $norm <= 5 ? 5 : 10 ) ) ) * $mag;
	}

	private static function fmt( float $v ): string {
		return abs( $v - round( $v ) ) < 1e-9 ? (string) (int) round( $v ) : rtrim( rtrim( number_format( $v, 2, '.', '' ), '0' ), '.' );
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'height' );
	}
}
