<?php
/**
 * URL safety for href/src values: PHP port of src/editor/support/safeHref.js.
 *
 * SafeUrl::clean( $url ) returns the URL (control characters removed,
 * whitespace trimmed) when it is safe to use, or '' when it must not be used.
 *
 * Allowed: http, https, mailto, tel and anything with no scheme at all
 * (`/path`, `#frag`, `?q`, `./a`, `../a`, `contact`). Every other scheme
 * (javascript, data, vbscript, file, blob, ...) is rejected, also when it is
 * hidden behind case changes, control/invisible characters, HTML entities
 * (with or without `;`), percent encoding (repeated up to 8 rounds; still
 * changing after that = rejected), or compatibility forms (NFKC, when the
 * intl Normalizer is available). Invalid UTF-8 is rejected.
 *
 * Callers still escape on output (esc_url / esc_attr).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Support;

defined( 'ABSPATH' ) || exit;

final class SafeUrl {

	/**
	 * Allowed schemes (also the wp_kses protocol list for rich text).
	 *
	 * @var string[]
	 */
	public const SCHEMES = array( 'http', 'https', 'mailto', 'tel' );

	/**
	 * Decoding rounds before giving up.
	 */
	private const MAX_ROUNDS = 8;

	/**
	 * Control characters (C0, DEL, C1).
	 */
	private const CONTROL = '/[\x{0000}-\x{001F}\x{007F}-\x{009F}]/u';

	/**
	 * Characters a browser may ignore or that are invisible; removed before
	 * the scheme is read. Same set as IGNORABLE in safeHref.js.
	 */
	private const IGNORABLE = '/[\x{0000}-\x{0020}\x{007F}-\x{00A0}\x{00AD}\x{034F}\x{061C}\x{115F}\x{1160}\x{17B4}\x{17B5}\x{180E}\x{2000}-\x{200F}\x{2028}-\x{202F}\x{205F}-\x{206F}\x{3000}\x{3164}\x{FEFF}\x{FFA0}]/u';

	/**
	 * What JavaScript's String.prototype.trim() removes.
	 */
	private const JS_TRIM = '/\A[\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]+|[\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]+\z/u';

	/**
	 * Named entities that are decoded.
	 *
	 * @var array<string,string>
	 */
	private const NAMED_ENTITIES = array(
		'tab'     => "\t",
		'newline' => "\n",
		'colon'   => ':',
		'sol'     => '/',
		'bsol'    => '\\',
		'lpar'    => '(',
		'rpar'    => ')',
		'amp'     => '&',
		'lt'      => '<',
		'gt'      => '>',
		'quot'    => '"',
		'apos'    => "'",
		'period'  => '.',
		'comma'   => ',',
		'semi'    => ';',
		'num'     => '#',
		'percnt'  => '%',
		'equals'  => '=',
		'quest'   => '?',
		'excl'    => '!',
		'lowbar'  => '_',
		'commat'  => '@',
		'plus'    => '+',
		'hyphen'  => '-',
		'dash'    => '-',
		'nbsp'    => "\u{00A0}",
		'shy'     => "\u{00AD}",
	);

	/**
	 * A safe URL, or ''.
	 *
	 * @param mixed $url Raw value.
	 */
	public static function clean( mixed $url ): string {
		if ( ! is_string( $url ) || ! mb_check_encoding( $url, 'UTF-8' ) ) {
			return '';
		}

		$cleaned = (string) preg_replace( self::JS_TRIM, '', (string) preg_replace( self::CONTROL, '', $url ) );

		if ( '' === $cleaned ) {
			return '';
		}

		$scheme = self::scheme_of( $url );

		if ( null === $scheme || ( '' !== $scheme && ! in_array( $scheme, self::SCHEMES, true ) ) ) {
			return '';
		}

		return $cleaned;
	}

	/**
	 * clean() and then esc_url() with SCHEMES, ready for an href/src
	 * attribute; '' when the attribute must be left out (rejected by clean(),
	 * or esc_url() refuses it, for example `#a:b`, which WordPress would
	 * otherwise cut down to `b`). Callers print no attribute for ''.
	 *
	 * @param mixed $url Raw value.
	 */
	public static function esc( mixed $url ): string {
		$clean = self::clean( $url );

		if ( '' === $clean ) {
			return '';
		}

		// esc_url() turns a bare relative value (`contact`, `../a`) into `http://...`.
		// Escape it behind a `/` and cut the `/` off again; host-like input
		// (`example.com/x`) is left to esc_url(), which adds the scheme.
		if ( ! preg_match( '#^([a-z][a-z0-9+.-]*:|[/\\#?])#i', $clean ) ) {
			$first = (string) strtok( $clean, '/?#' );
			if ( '.' === $first || '..' === $first || ! str_contains( $first, '.' ) || str_starts_with( $clean, './' ) ) {
				$escaped = esc_url( '/' . $clean, self::SCHEMES );

				return str_starts_with( $escaped, '/' ) ? substr( $escaped, 1 ) : '';
			}
		}

		$escaped = esc_url( $clean, self::SCHEMES );

		// wee-patch-1185: a site-root link (`/about`, never `//host`) may be moved by an add-on, for example inside a demo.
		if ( str_starts_with( $escaped, '/' ) && ! str_starts_with( $escaped, '//' ) ) {
			$escaped = (string) apply_filters( 'wee_builder_local_url', $escaped );
		}

		return $escaped;
	}

	/**
	 * A safe URL for a rich-text href, or '' when the link must lose its href.
	 *
	 * clean() first; then WordPress's protocol filter (wp_kses_bad_protocol(),
	 * used by wp_kses() on href) is simulated with the same allowed schemes:
	 * when it would cut a disallowed "scheme" off (`/a:b` -> `b`,
	 * `ht%74ps://x` -> `//x`), the URL is rejected instead of keeping the
	 * remainder. Otherwise the value WordPress would store is returned (scheme
	 * lower-cased, spaces around the colon removed). Same algorithm as
	 * richtextHref() in src/editor/support/safeHref.js.
	 *
	 * @param mixed $url Raw value.
	 */
	public static function richtext_href( mixed $url ): string {
		$clean = self::clean( $url );

		if ( '' === $clean ) {
			return '';
		}

		$kept = self::kses_protocol( $clean );

		return null === $kept || '' === self::clean( $kept ) ? '' : $kept;
	}

	/**
	 * Port of wp_kses_bad_protocol() with SCHEMES: the resulting value, or
	 * null when a disallowed scheme would be cut off (or the value does not
	 * settle within six rounds, where WordPress returns '').
	 *
	 * @param string $content Value.
	 */
	public static function kses_protocol( string $content ): ?string {
		$content = self::kses_no_null( $content );

		if ( str_starts_with( $content, 'https://' ) || str_starts_with( $content, 'http://' ) ) {
			return $content;
		}

		for ( $round = 0; $round < 6; $round++ ) {
			$previous = $content;
			$content  = (string) preg_replace( '/(&#0*58(?![;0-9])|&#x0*3a(?![;a-f0-9]))/i', '$1;', $content );
			$parts    = preg_split( '/:|&#0*58;|&#x0*3a;|&colon;/i', $content, 2 );

			if ( is_array( $parts ) && isset( $parts[1] ) && ! str_contains( $parts[0], '/?' ) ) {
				$scheme = self::kses_scheme( $parts[0] );

				if ( ! in_array( $scheme, self::SCHEMES, true ) ) {
					return null;
				}

				$content = $scheme . ':' . trim( $parts[1] );
			}

			if ( $content === $previous ) {
				return $content;
			}
		}

		return null;
	}

	/**
	 * As wp_kses_bad_protocol_once2(): numeric entities (byte value), no
	 * whitespace, no NUL, lower case.
	 */
	private static function kses_scheme( string $scheme ): string {
		$scheme = (string) preg_replace_callback( '/&#([0-9]+);/', static fn( array $m ): string => chr( ( (int) substr( $m[1], -8 ) ) & 255 ), $scheme );
		$scheme = (string) preg_replace_callback( '/&#[Xx]([0-9A-Fa-f]+);/', static fn( array $m ): string => chr( ( (int) hexdec( substr( $m[1], -2 ) ) ) & 255 ), $scheme );
		$scheme = (string) preg_replace( '/\s/', '', $scheme );

		return strtolower( self::kses_no_null( $scheme ) );
	}

	/**
	 * As wp_kses_no_null().
	 */
	private static function kses_no_null( string $text ): string {
		$text = (string) preg_replace( '/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $text );

		return (string) preg_replace( '/\\\\+0+/', '', $text );
	}

	/**
	 * Lower-case scheme after all decoding, '' for none, null when the value
	 * keeps changing after MAX_ROUNDS.
	 */
	private static function scheme_of( string $url ): ?string {
		$current = $url;

		for ( $round = 0; $round < self::MAX_ROUNDS; $round++ ) {
			$next = self::fold( $current );

			if ( $next === $current ) {
				return 1 === preg_match( '/\A([a-z][a-z0-9+.\-]*):/i', $current, $m ) ? strtolower( $m[1] ) : '';
			}

			$current = $next;
		}

		return null;
	}

	/**
	 * One round: entities, then percent escapes, then NFKC, then drop ignorable characters.
	 */
	private static function fold( string $text ): string {
		$out = self::decode_percent( self::decode_entities( $text ) );

		if ( class_exists( '\Normalizer' ) ) {
			$normalized = \Normalizer::normalize( $out, \Normalizer::FORM_KC );

			if ( is_string( $normalized ) ) {
				$out = $normalized;
			}
		}

		return (string) preg_replace( self::IGNORABLE, '', $out );
	}

	/**
	 * Numeric and a few named entities; the trailing `;` is optional.
	 */
	private static function decode_entities( string $text ): string {
		$text = (string) preg_replace_callback(
			'/&#x([0-9a-f]+);?/i',
			static fn( array $m ): string => self::code_point( $m[1], 16 ),
			$text
		);
		$text = (string) preg_replace_callback(
			'/&#([0-9]+);?/',
			static fn( array $m ): string => self::code_point( $m[1], 10 ),
			$text
		);

		return (string) preg_replace_callback(
			'/&([a-z]+);?/i',
			static function ( array $m ): string {
				$key = strtolower( $m[1] );
				return self::NAMED_ENTITIES[ $key ] ?? $m[0];
			},
			$text
		);
	}

	/**
	 * `%XX` -> the character U+00XX (as safeHref.js does with fromCharCode).
	 */
	private static function decode_percent( string $text ): string {
		return (string) preg_replace_callback(
			'/%([0-9a-f]{2})/i',
			static fn( array $m ): string => (string) mb_chr( (int) hexdec( $m[1] ), 'UTF-8' ),
			$text
		);
	}

	/**
	 * The character for a numeric reference, or '' when out of range.
	 */
	private static function code_point( string $digits, int $base ): string {
		$digits = ltrim( $digits, '0' );

		if ( '' === $digits ) {
			return "\0";
		}

		if ( strlen( $digits ) > ( 16 === $base ? 6 : 7 ) ) {
			return '';
		}

		$code = (int) ( 16 === $base ? hexdec( $digits ) : $digits );

		if ( $code > 0x10FFFF ) {
			return '';
		}

		// A lone surrogate is a real (non-ignorable) character in JavaScript;
		// U+FFFD keeps the same scheme result here.
		if ( $code >= 0xD800 && $code <= 0xDFFF ) {
			return "\u{FFFD}";
		}

		$char = mb_chr( $code, 'UTF-8' );

		return is_string( $char ) ? $char : '';
	}
}
