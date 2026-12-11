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

		$query = array();

		foreach ( array_keys( $used ) as $name ) {
			$query[] = 'family=' . str_replace( ' ', '+', (string) $name );
		}

		return '@import url("https://fonts.googleapis.com/css2?' . implode( '&', $query ) . '&display=swap");';
	}
}
