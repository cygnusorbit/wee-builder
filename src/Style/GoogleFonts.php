<?php
/**
 * Google Fonts used by a piece of CSS.
 *
 * The family list is assets/google-fonts.json (same file the editor's font
 * pickers use). import() scans compiled CSS for `font-family` and
 * `--wee-font-*` declarations and returns one `@import` of the Google Fonts
 * stylesheet for the families found (empty when none), to be put first in the
 * CSS. Only names from the list are ever put in the URL, and those contain
 * just letters, digits, spaces, `_` and `-`.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Style;

/**
 * Detects and imports the Google Fonts a CSS string uses.
 */
final class GoogleFonts {

	/** Most families in one import (keeps the URL short). */
	private const MAX = 12;

	/**
	 * @var array<string,true>|null
	 */
	private static ?array $names = null;

	/**
	 * The family names, as array keys.
	 *
	 * @return array<string,true>
	 */
	public static function names(): array {
		if ( null === self::$names ) {
			$file  = WEE_BUILDER_PATH . 'assets/google-fonts.json';
			$list  = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local file.
			$names = array();

			foreach ( is_array( $list ) ? $list : array() as $name ) {
				if ( is_string( $name ) ) {
					$names[ $name ] = true;
				}
			}

			self::$names = $names;
		}

		return self::$names;
	}

	/**
	 * wee-patch-1194: font-display for the fonts the builder declares. Default swap; an add-on (Options > Font Face Rendering)
	 * answers the filter `wee_builder_font_display` with `block` or `swap`.
	 */
	public static function display(): string {
		return 'block' === apply_filters( 'wee_builder_font_display', 'swap' ) ? 'block' : 'swap';
	}

	/**
	 * wee-patch-1192: the Standard Fonts stacks (assets/standard-fonts.json, the file the editor's picker imports).
	 *
	 * @return string[]
	 */
	public static function standard(): array {
		$file = WEE_BUILDER_PATH . 'assets/standard-fonts.json';
		$list = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

		return array_values( array_filter( is_array( $list ) ? $list : array(), 'is_string' ) );
	}

	/**
	 * Google families that ship a width (wdth) axis, with the axis range to
	 * request, so `font-stretch` has a real width axis to work with (a static
	 * 400 face ignores it) and every weight is the real face, not a faux bold.
	 * The fonts are imported per CSS chunk (tokens, page), so this cannot depend
	 * on the chunk that sets `font-stretch`.
	 *
	 * @var array<string,string>
	 */
	private const WIDTH_AXES = array(
		'Archivo'    => 'wdth,wght@62..125,100..900',
		'Roboto Flex' => 'wdth,wght@25..151,100..1000',
		'Anybody'    => 'wdth,wght@50..150,100..900',
		'Encode Sans' => 'wdth,wght@75..125,100..900',
		'Plus Jakarta Sans' => 'wght@200..800',
	);

	/**
	 * wee-patch-1201: regular and bold, plus every other weight the CSS sets, as `400;700;900`.
	 * Google skips a weight that a family does not have.
	 *
	 * @param string $css Compiled CSS.
	 */
	private static function weights( string $css ): string {
		preg_match_all( '/(?:font-weight|--wee-[a-z0-9-]*weight)\s*:\s*([1-9]00)\b/i', $css, $found );

		$weights = array_unique( array_merge( array( 400, 700 ), array_map( 'intval', $found[1] ) ) );
		sort( $weights );

		return implode( ';', $weights );
	}

	/**
	 * The font declarations written into the markup (text toolbar spans), so
	 * that their families are imported too. wee-patch-1311.
	 */
	public static function inline( string $html ): string {
		if ( false === stripos( $html, 'font-family' ) ) {
			return '';
		}

		preg_match_all( '/<span\b[^>]*\sstyle="([^"]*font-family[^"]*)"/i', $html, $found );

		return $found[1] ? ';' . implode( ';', $found[1] ) . ';' : '';
	}

	/**
	 * `@import` for the Google families the CSS uses, or ''.
	 *
	 * @param string $css Compiled CSS.
	 */
	public static function import( string $css ): string {
		if ( '' === $css || false === stripos( $css, 'font' ) ) {
			return '';
		}

		if ( 1 > (int) preg_match_all( '/(?:font-family|--wee-font-[a-z0-9-]+)\s*:\s*([^;}]*)/i', $css, $found ) ) {
			return '';
		}

		$names = self::names();
		$used  = array();

		foreach ( $found[1] as $declaration ) {
			foreach ( explode( ',', $declaration ) as $part ) {
				$name = trim( $part, " \t\n\r\"'" );

				if ( isset( $names[ $name ] ) ) {
					$used[ $name ] = true;
				}

				if ( count( $used ) >= self::MAX ) {
					break 2;
				}
			}
		}

		if ( array() === $used ) {
			return '';
		}

		$query   = array();
		$weights = self::weights( $css );

		foreach ( array_keys( $used ) as $name ) {
			$family = 'family=' . str_replace( ' ', '+', (string) $name );

			$family .= ':' . ( self::WIDTH_AXES[ $name ] ?? 'wght@' . $weights );

			$query[] = $family;
		}

		return '@import url("https://fonts.googleapis.com/css2?' . implode( '&', $query ) . '&display=' . self::display() . '");';
	}
}
