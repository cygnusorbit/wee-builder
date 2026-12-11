<?php
/**
 * Rich text output/input filter shared by the Sanitizer (input) and the
 * elements that print rich text (Text, Tabs, Accordion).
 *
 * RichText::kses( $html ) = wp_kses() with Sanitizer::RICHTEXT_TAGS and the
 * SafeUrl schemes, except for href: wp_kses() would cut a disallowed scheme
 * off and keep the remainder (`javascript:alert(1)` -> `alert(1)`, a
 * relative link). Here kses leaves href alone (the `wp_kses_uri_attributes`
 * filter drops href for this one call) and every href in kses' output is
 * then checked with SafeUrl::richtext_href(): a rejected value removes the
 * attribute, an accepted one is stored as WordPress would store it.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Support;

use WeeBuilder\Model\Sanitizer;

defined( 'ABSPATH' ) || exit;

final class RichText {

	/**
	 * Filtered rich text.
	 *
	 * @param string $html Raw HTML.
	 */
	public static function kses( string $html ): string {
		$html = (string) preg_replace( '#<(script|style)\b[^>]*>.*?</\1\s*>#is', '', $html );
		$keep_href = static fn( $uris ): array => array_values( array_diff( (array) $uris, array( 'href' ) ) );

		add_filter( 'wp_kses_uri_attributes', $keep_href, PHP_INT_MAX );

		try {
			$out = wp_kses( $html, Sanitizer::RICHTEXT_TAGS, SafeUrl::SCHEMES );
		} finally {
			remove_filter( 'wp_kses_uri_attributes', $keep_href, PHP_INT_MAX );
		}

		return self::hrefs( $out );
	}

	/**
	 * Check every href in (kses-normalised) HTML.
	 *
	 * @param string $html HTML from wp_kses().
	 */
	private static function hrefs( string $html ): string {
		if ( false === stripos( $html, 'href' ) ) {
			return $html;
		}

		$tags    = new \WP_HTML_Tag_Processor( $html );
		$removed = false;

		while ( $tags->next_tag() ) {
			$value = $tags->get_attribute( 'href' );

			if ( null === $value ) {
				continue;
			}

			$safe = is_string( $value ) ? SafeUrl::richtext_href( $value ) : '';

			if ( '' === $safe ) {
				$tags->remove_attribute( 'href' );
				$removed = true;
			} elseif ( $safe !== $value ) {
				$tags->set_attribute( 'href', $safe );
			}
		}

		$out = $tags->get_updated_html();

		if ( ! $removed ) {
			return $out;
		}

		// Spaces left by the removal: `<a >` -> `<a>`, `<a  x="">` -> `<a x="">`.
		// Attribute values never hold a raw `>` after kses (it is `&gt;`).
		$out = (string) preg_replace( '/(<a\b[^>]*?)\s+>/i', '$1>', $out );

		return (string) preg_replace( '/<a\s{2,}/i', '<a ', $out );
	}
}
