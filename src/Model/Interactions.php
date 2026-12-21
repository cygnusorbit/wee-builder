<?php
/**
 * Element interactions (Elementor-style): a list per element in
 * `advanced.interactions`, each one a trigger + an effect.
 *
 * Item: { trigger, effect, type, direction?, repeat?, times?, replay?, duration,
 * delay, start, end, relative, easing, devices, custom? } (see sanitize()). The
 * editor mirrors these rules in src/editor/model/interactions.js; the shared
 * cases are in tests/fixtures/model/interactions-cases.json. Rendered as the
 * `data-wee-ix` JSON attribute and played by assets/interactions.js.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Model;

/**
 * Cleans the interactions of a node.
 */
final class Interactions {

	public const MAX = 8;

	public const TRIGGERS = array( 'load', 'view', 'scroll', 'hover', 'click' );

	public const EFFECTS = array( 'fade', 'slide', 'scale', 'custom' );

	public const DIRECTIONS = array( 'top', 'bottom', 'left', 'right' );

	public const EASINGS = array( 'easeIn', 'easeInOut', 'easeOut', 'backIn', 'backInOut', 'backOut', 'linear' );

	public const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * wee-patch-314: older Motion (fx) kinds that can be switched off, with the fx keys of each.
	 *
	 * @var array<string,array<int,string>>
	 */
	public const FX_MOTION = array(
		'animIn'     => array( 'animIn', 'animDelay', 'animDuration', 'animStagger', 'animRepeat' ),
		'textReveal' => array( 'textReveal' ),
		'hoverFx'    => array( 'hoverFx' ),
		'parallax'   => array( 'parallax' ),
	);

	/**
	 * Custom effect properties: key => [ min, max ].
	 *
	 * @var array<string,array{0:float,1:float}>
	 */
	public const CUSTOM = array(
		'opacity' => array( 0, 100 ),
		'scaleX'  => array( -10, 10 ),
		'scaleY'  => array( -10, 10 ),
		'moveX'   => array( -5000, 5000 ),
		'moveY'   => array( -5000, 5000 ),
		'moveZ'   => array( -5000, 5000 ),
		'rotateX' => array( -3600, 3600 ),
		'rotateY' => array( -3600, 3600 ),
		'rotateZ' => array( -3600, 3600 ),
		'skewX'   => array( -180, 180 ),
		'skewY'   => array( -180, 180 ),
	);

	/**
	 * Clean a list (at most MAX items); anything invalid falls back to the defaults.
	 *
	 * @param mixed $raw Raw `advanced.interactions`.
	 * @return array<int,array<string,mixed>>
	 */
	public static function sanitize( mixed $raw ): array {
		if ( ! is_array( $raw ) || ! array_is_list( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( $raw as $item ) {
			if ( count( $out ) >= self::MAX ) {
				break;
			}

			if ( is_array( $item ) ) {
				$out[] = self::item( $item );
			}
		}

		return $out;
	}

	/**
	 * The interactions that play (those not switched off).
	 *
	 * @param array<int,array<string,mixed>> $items Sanitized list.
	 * @return array<int,array<string,mixed>>
	 */
	public static function active( array $items ): array {
		return array_values( array_filter( $items, static fn ( $item ) => ! is_array( $item ) || true !== ( $item['off'] ?? null ) ) );
	}

	/**
	 * Clean `advanced.fxOff`: known kinds, canonical order.
	 *
	 * @param mixed $raw Raw list.
	 * @return array<int,string>
	 */
	public static function sanitize_fx_off( mixed $raw ): array {
		if ( ! is_array( $raw ) ) {
			return array();
		}

		return array_values( array_filter( array_keys( self::FX_MOTION ), static fn ( $kind ) => in_array( $kind, $raw, true ) ) );
	}

	/**
	 * The fx without the switched-off kinds.
	 *
	 * @param array<string,mixed> $fx  Fx values.
	 * @param array<int,string>   $off Kinds switched off.
	 * @return array<string,mixed>
	 */
	public static function fx_without( array $fx, array $off ): array {
		foreach ( $off as $kind ) {
			foreach ( self::FX_MOTION[ $kind ] ?? array() as $key ) {
				unset( $fx[ $key ] );
			}
		}

		return $fx;
	}

	/**
	 * One interaction.
	 *
	 * @param array<string,mixed> $raw Raw item.
	 * @return array<string,mixed>
	 */
	private static function item( array $raw ): array {
		$trigger = self::pick( $raw['trigger'] ?? null, self::TRIGGERS, 'load' );
		$effect  = self::pick( $raw['effect'] ?? null, self::EFFECTS, 'fade' );
		$out     = array(
			'trigger' => $trigger,
			'effect'  => $effect,
		);

		if ( 'custom' !== $effect ) {
			$out['type'] = self::pick( $raw['type'] ?? null, array( 'in', 'out' ), 'in' );
			$dir         = self::pick( $raw['direction'] ?? null, self::DIRECTIONS, '' );

			if ( '' !== $dir ) {
				$out['direction'] = $dir;
			}
		} else {
			$out['type'] = 'in';
		}

		if ( 'scroll' === $trigger ) {
			$out['start']    = self::whole( $raw['start'] ?? null, 0, 100 ) ?? 85;
			$out['end']      = self::whole( $raw['end'] ?? null, 0, 100 ) ?? 15;
			$out['relative'] = self::pick( $raw['relative'] ?? null, array( 'viewport', 'page' ), 'viewport' );
		} else {
			$repeat = self::pick( $raw['repeat'] ?? null, array( 'times', 'loop' ), '' );

			if ( '' !== $repeat ) {
				$out['repeat'] = $repeat;

				if ( 'times' === $repeat ) {
					$out['times'] = self::whole( $raw['times'] ?? null, 1, 20 ) ?? 1;
				}
			}

			if ( 'view' === $trigger && true === ( $raw['replay'] ?? null ) ) {
				$out['replay'] = true;
			}

			$out['duration'] = self::whole( $raw['duration'] ?? null, 0, 10000 ) ?? 600;
			$out['delay']    = self::whole( $raw['delay'] ?? null, 0, 10000 ) ?? 0;
		}

		$out['easing']  = self::pick( $raw['easing'] ?? null, self::EASINGS, 'easeIn' );
		$out['devices'] = self::devices( $raw['devices'] ?? null );

		if ( 'custom' === $effect ) {
			$custom = self::custom( $raw['custom'] ?? null );

			if ( array() !== $custom ) {
				$out['custom'] = $custom;
			}
		}

		if ( true === ( $raw['off'] ?? null ) ) {
			$out['off'] = true;
		}

		return $out;
	}

	/**
	 * A value from a list, or the default.
	 *
	 * @param mixed             $value   Raw.
	 * @param array<int,string> $allowed Allowed values.
	 * @param string            $default Default.
	 */
	private static function pick( mixed $value, array $allowed, string $default ): string {
		return is_string( $value ) && in_array( $value, $allowed, true ) ? $value : $default;
	}

	/**
	 * A number in range (at most 3 decimals) or null.
	 *
	 * @param mixed $value Raw.
	 * @param float $min   Min.
	 * @param float $max   Max.
	 * @return int|float|null
	 */
	private static function number( mixed $value, float $min, float $max ): int|float|null {
		if ( is_bool( $value ) || ! is_numeric( $value ) ) {
			return null;
		}

		$n = (float) $value;

		if ( $n < $min || $n > $max ) {
			return null;
		}

		$n = round( $n, 3 );

		return floor( $n ) === $n ? (int) $n : $n;
	}

	/**
	 * A whole number in range or null.
	 *
	 * @param mixed $value Raw.
	 * @param int   $min   Min.
	 * @param int   $max   Max.
	 */
	private static function whole( mixed $value, int $min, int $max ): ?int {
		$n = self::number( $value, $min, $max );

		return null === $n ? null : (int) round( (float) $n );
	}

	/**
	 * Devices in canonical order; none valid means all.
	 *
	 * @param mixed $raw Raw list.
	 * @return array<int,string>
	 */
	private static function devices( mixed $raw ): array {
		$list = is_array( $raw ) ? array_values( array_filter( self::DEVICES, static fn ( $d ) => in_array( $d, $raw, true ) ) ) : array();

		return array() === $list ? self::DEVICES : $list;
	}

	/**
	 * Custom effect: { from: { prop: n }, to: { prop: n } }, only known props in range.
	 *
	 * @param mixed $raw Raw.
	 * @return array<string,array<string,int|float>>
	 */
	private static function custom( mixed $raw ): array {
		if ( ! is_array( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( array( 'from', 'to' ) as $side ) {
			$part = array();

			foreach ( self::CUSTOM as $key => $range ) {
				$n = isset( $raw[ $side ] ) && is_array( $raw[ $side ] ) && array_key_exists( $key, $raw[ $side ] ) ? self::number( $raw[ $side ][ $key ], $range[0], $range[1] ) : null;

				if ( null !== $n ) {
					$part[ $key ] = $n;
				}
			}

			if ( array() !== $part ) {
				$out[ $side ] = $part;
			}
		}

		return $out;
	}
}
