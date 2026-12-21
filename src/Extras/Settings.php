<?php
/**
 * Extras: site-wide animation and effect settings (Extras screen). Patch 417.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Extras;

defined( 'ABSPATH' ) || exit;

final class Settings {

	public const OPTION = 'wee_extras';

	/**
	 * @return array<string,mixed>
	 */
	public static function defaults(): array {
		return array(
			'rail'          => false,
			'override'      => true,
			'scope'         => 'all',
			'side'          => 'right',
			'width'         => 60,
			'percent'       => true,
			'title'         => true,
			'auto'          => false,
			'sections'      => '',
			'line_color'    => '',
			'accent_color'  => '',
			'active_color'  => '',
			'ruler'         => true,
			'ruler_zoom'    => true,
			'hide_scrollbar' => true,
			'fly'           => true,
			'hero'          => false,
			'hero_anchor'   => 'wordmark',
			'font'          => '',
			'font_size'     => '',
			'font_weight'   => '',
			'letter_spacing' => '',
			'text_case'     => '',
			'intro_color'   => '',
			'intro_bg'      => '',
			'intro_loader'  => false,
			'intro_text'    => '',
			'intro_ms'      => '1200',
			'intro_once'    => true,
			'counter_before' => '',
			'counter_after'  => '',
			'counter_start'  => '1000',
			'counter_ms'     => '2000',
			'counter_rate'   => '0',
			'counter_sep'    => true,
			'counter_color'  => '',
			'counter_number_color' => '',
			'counter_number_bg'    => '',
		);
	}

	/**
	 * Font choices: the site's global font tokens (Options > Typography). '' = the rail's own default (mono).
	 *
	 * @return array<string,string>
	 */
	public static function fonts(): array {
		return array(
			''           => __( 'Global default (mono font)', 'wee-builder' ),
			'body'       => __( 'Body font', 'wee-builder' ),
			'heading'    => __( 'Heading font', 'wee-builder' ),
			'mono'       => __( 'Mono font', 'wee-builder' ),
			'accent'     => __( 'Accent font', 'wee-builder' ),
			'subheading' => __( 'Subheading font', 'wee-builder' ),
		);
	}

	/**
	 * CSS for the rail text from these settings ('' when everything follows the global defaults).
	 *
	 * @param array<string,mixed> $s Settings.
	 */
	public static function text_css( array $s ): string {
		$d = '';

		if ( '' !== $s['font'] ) {
			$d .= 'font-family:var(--wee-font-' . $s['font'] . ');';
		}
		if ( '' !== $s['font_size'] ) {
			$d .= 'font-size:' . (int) $s['font_size'] . 'px;';
		}
		if ( '' !== $s['font_weight'] ) {
			$d .= 'font-weight:' . (int) $s['font_weight'] . ';';
		}
		if ( '' !== $s['letter_spacing'] ) {
			$d .= 'letter-spacing:' . ( (int) $s['letter_spacing'] / 100 ) . 'em;';
		}
		if ( '' !== $s['text_case'] ) {
			$d .= 'text-transform:' . $s['text_case'] . ';';
		}

		return '' === $d ? '' : '.wee-rail[data-wee-extras]{' . $d . '}';
	}

	/**
	 * @param mixed $raw Raw values (form or stored).
	 * @return array<string,mixed>
	 */
	public static function sanitize( $raw ): array {
		$raw      = is_array( $raw ) ? $raw : array();
		$defaults = self::defaults();
		$out      = array();

		foreach ( $defaults as $key => $default ) {
			$value = array_key_exists( $key, $raw ) ? $raw[ $key ] : $default;

			if ( is_bool( $default ) ) {
				$out[ $key ] = true === $value || '1' === $value || 1 === $value || 'true' === $value;
				continue;
			}

			if ( is_int( $default ) ) {
				$out[ $key ] = max( 40, min( 120, (int) $value ) );
				continue;
			}

			$value = is_string( $value ) ? $value : '';

			if ( 'sections' === $key ) {
				$out[ $key ] = sanitize_textarea_field( $value );
			} elseif ( in_array( $key, array( 'line_color', 'accent_color', 'active_color', 'intro_color', 'intro_bg', 'counter_color', 'counter_number_color', 'counter_number_bg' ), true ) ) {
				$out[ $key ] = (string) sanitize_hex_color( trim( $value ) );
			} elseif ( 'hero_anchor' === $key ) {
				$anchor      = ltrim( trim( $value ), '#' );
				$out[ $key ] = 1 === preg_match( '/^[A-Za-z][A-Za-z0-9_\-:.]*$/', $anchor ) ? $anchor : 'wordmark';
			} elseif ( 'font' === $key ) {
				$out[ $key ] = in_array( $value, array_keys( self::fonts() ), true ) ? $value : '';
			} elseif ( 'font_size' === $key ) {
				$out[ $key ] = '' !== trim( $value ) ? (string) max( 8, min( 40, (int) $value ) ) : '';
			} elseif ( 'font_weight' === $key ) {
				$out[ $key ] = in_array( $value, array( '300', '400', '500', '600', '700', '800' ), true ) ? $value : '';
			} elseif ( 'letter_spacing' === $key ) {
				$out[ $key ] = '' !== trim( $value ) ? (string) max( -5, min( 50, (int) $value ) ) : '';
			} elseif ( 'intro_ms' === $key ) {
				$out[ $key ] = '' === trim( $value ) ? '1200' : (string) max( 300, min( 4000, (int) $value ) );
			} elseif ( 'counter_start' === $key ) {
				$out[ $key ] = (string) max( 0, min( 1000000000000, (int) preg_replace( '/[^0-9]/', '', $value ) ) );
			} elseif ( 'counter_ms' === $key ) {
				$out[ $key ] = '' === trim( $value ) ? '2000' : (string) max( 0, min( 20000, (int) $value ) );
			} elseif ( 'counter_rate' === $key ) {
				$out[ $key ] = (string) max( 0, min( 100000, (int) $value ) );
			} elseif ( 'text_case' === $key ) {
				$out[ $key ] = in_array( $value, array( 'uppercase', 'none', 'capitalize' ), true ) ? $value : '';
			} elseif ( 'scope' === $key ) {
				$out[ $key ] = in_array( $value, array( 'all', 'front' ), true ) ? $value : 'all';
			} elseif ( 'side' === $key ) {
				$out[ $key ] = in_array( $value, array( 'right', 'left' ), true ) ? $value : 'right';
			} else {
				$out[ $key ] = sanitize_text_field( $value );
			}
		}

		return $out;
	}

	/**
	 * @return array<string,mixed>
	 */
	public static function get(): array {
		$raw = get_option( self::OPTION, array() );
		$raw = is_array( $raw ) ? $raw : array();

		// Intro loader used to live in Options > Layout: until it is saved here, keep showing those values.
		if ( ! array_key_exists( 'intro_loader', $raw ) && class_exists( '\\WeeCore\\Options\\Store' ) ) {
			$all = get_option( \WeeCore\Options\Store::OPTION, array() );
			$old = is_array( $all ) && isset( $all['layout'] ) && is_array( $all['layout'] ) ? $all['layout'] : array();

			foreach ( array( 'intro_loader', 'intro_text', 'intro_ms', 'intro_once' ) as $k ) {
				if ( array_key_exists( $k, $old ) ) {
					$raw[ $k ] = $old[ $k ];
				}
			}
		}

		return self::sanitize( $raw );
	}
}
