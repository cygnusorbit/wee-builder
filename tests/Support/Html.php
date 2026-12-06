<?php
/**
 * Test helper: HTML in a canonical form, so golden comparisons pass on
 * every supported WordPress version. WordPress trunk (7.3-alpha) changed
 * wp_kses() output: `<br />` became `<br>`, attributes are sorted by name
 * and tag names are lower-cased. Html::normalize() applies exactly those
 * rules to both sides of a comparison:
 *
 * - tag names (opening and closing) are lower-cased;
 * - attributes are re-printed as name="value", sorted by name (values are
 *   kept byte for byte; single-quoted or unquoted values get double quotes);
 * - the XHTML self-closing slash is dropped (`<br />`, `<br/>` -> `<br>`).
 *
 * Text, comments and entity spelling are left alone.
 *
 * @package WeeBuilder
 */

namespace WeeBuilderTests;

final class Html {

	/**
	 * Canonical form of an HTML string.
	 */
	public static function normalize( string $html ): string {
		$out = preg_replace_callback(
			'#<(/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"\'<>/=]+(?:\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s"\'=<>`]+))?)*)\s*/?\s*>#',
			static function ( array $m ): string {
				$attrs = array();
				if ( '' !== $m[3] && preg_match_all( '#([^\s"\'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+)))?#', $m[3], $found, PREG_SET_ORDER ) ) {
					foreach ( $found as $a ) {
						$value                          = $a[2] ?? '';
						$value                          = '' !== $value ? $value : ( $a[3] ?? '' );
						$value                          = '' !== $value ? $value : ( $a[4] ?? '' );
						$attrs[ strtolower( $a[1] ) ] = strtolower( $a[1] ) . '="' . str_replace( '"', '&quot;', $value ) . '"';
					}
				}
				ksort( $attrs, SORT_STRING );

				return '<' . $m[1] . strtolower( $m[2] ) . ( $attrs ? ' ' . implode( ' ', $attrs ) : '' ) . '>';
			},
			$html
		);

		return is_string( $out ) ? $out : $html;
	}

	/**
	 * normalize() on every string inside an array (keys kept).
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	public static function normalize_deep( mixed $value ): mixed {
		if ( is_string( $value ) ) {
			return self::normalize( $value );
		}

		if ( is_array( $value ) ) {
			foreach ( $value as $key => $item ) {
				$value[ $key ] = self::normalize_deep( $item );
			}
		}

		return $value;
	}
}
