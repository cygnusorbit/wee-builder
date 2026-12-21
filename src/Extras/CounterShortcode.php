<?php
/**
 * [weelloow_counter]: the Extras > Counter number (with text before and after it) anywhere in content.
 * Every attribute is optional and overrides the Extras value: before, after, start, duration (ms count-up
 * time), rate (numbers added per second after the count-up), separator (1/0), color, number_color, number_bg.
 * Patch 795.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Extras;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class CounterShortcode {

	public const TAG = 'weelloow_counter';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_shortcode( self::TAG, array( self::class, 'render' ) );
	}

	/**
	 * @param mixed  $atts    Shortcode attributes.
	 * @param mixed  $content Unused (null for a self-closing shortcode).
	 * @param mixed  $tag     Tag.
	 */
	public static function render( $atts = array(), $content = '', $tag = self::TAG ): string {
		unset( $content, $tag );

		$s = Settings::get();
		$a = shortcode_atts(
			array(
				'before'       => $s['counter_before'],
				'after'        => $s['counter_after'],
				'start'        => $s['counter_start'],
				'duration'     => $s['counter_ms'],
				'rate'         => $s['counter_rate'],
				'separator'    => $s['counter_sep'] ? '1' : '0',
				'color'        => $s['counter_color'],
				'number_color' => $s['counter_number_color'],
				'number_bg'    => $s['counter_number_bg'],
			),
			is_array( $atts ) ? $atts : array(),
			self::TAG
		);

		$end      = max( 0, min( 1000000000000, (int) preg_replace( '/[^0-9]/', '', (string) $a['start'] ) ) );
		$duration = max( 0, min( 20000, (int) $a['duration'] ) );
		$rate     = max( 0, min( 100000, (int) $a['rate'] ) );
		$sep      = in_array( strtolower( (string) $a['separator'] ), array( '1', 'true', 'yes', 'on' ), true );
		$color    = (string) sanitize_hex_color( (string) $a['color'] );
		$ncolor   = (string) sanitize_hex_color( (string) $a['number_color'] );
		$nbg      = (string) sanitize_hex_color( (string) $a['number_bg'] );

		Assets::register();
		wp_enqueue_script( Assets::COUNTER );

		$from  = $duration > 0 ? 0 : $end;
		$shown = $sep ? number_format( $end, 0, '.', ',' ) : (string) $end;

		$num_style = ( '' !== $ncolor ? 'color:' . $ncolor . ';' : '' ) . ( '' !== $nbg ? 'background:' . $nbg . ';padding:.25em .6em;' : '' );
		$number    = '<span class="wee-counter__number" data-wee-counter-start="' . $from . '" data-wee-counter-end="' . $end . '" data-wee-counter-duration="' . $duration . '"'
			. ( $rate > 0 ? ' data-wee-counter-rate="' . $rate . '"' : '' )
			. ( $sep ? ' data-wee-counter-sep="1"' : '' )
			. ( '' !== $num_style ? ' style="' . esc_attr( $num_style ) . '"' : '' )
			. '>' . esc_html( $shown ) . '</span>';

		$before = '' !== trim( (string) $a['before'] ) ? '<span class="wee-ex-counter__before">' . esc_html( (string) $a['before'] ) . '</span>' : '';
		$after  = '' !== trim( (string) $a['after'] ) ? '<span class="wee-ex-counter__after">' . esc_html( (string) $a['after'] ) . '</span>' : '';
		$wrap   = 'display:inline-flex;flex-wrap:wrap;align-items:center;gap:.4em;font-variant-numeric:tabular-nums;' . ( '' !== $color ? 'color:' . $color . ';' : '' );

		return '<span class="wee-ex-counter" style="' . esc_attr( $wrap ) . '">' . $before . $number . $after . '</span>';
	}
}
