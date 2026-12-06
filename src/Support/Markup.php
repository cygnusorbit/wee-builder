<?php
/**
 * Small HTML helpers shared by elements (links and images). Every value is
 * cleaned (Support\SafeUrl) and escaped here.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Support;

defined( 'ABSPATH' ) || exit;

final class Markup {

	/**
	 * Rel tokens a link may carry from its settings.
	 *
	 * @var string[]
	 */
	private const REL_TOKENS = array( 'nofollow', 'sponsored', 'ugc' );

	/**
	 * Attributes of a link value `{url, target, rel}` (leading space), or ''
	 * when it has no safe URL. A new tab adds `noopener noreferrer`.
	 *
	 * @param mixed $link Link value.
	 */
	public static function link_attributes( mixed $link ): string {
		$link = is_array( $link ) ? $link : array();
		$href = isset( $link['url'] ) ? SafeUrl::esc( $link['url'] ) : '';

		if ( '' === $href ) {
			return '';
		}

		$rel   = isset( $link['rel'] ) && is_string( $link['rel'] ) ? $link['rel'] : '';
		$rels  = array_values( array_intersect( self::REL_TOKENS, (array) preg_split( '/\s+/', strtolower( $rel ), -1, PREG_SPLIT_NO_EMPTY ) ) );
		$attrs = ' href="' . $href . '"';

		if ( isset( $link['target'] ) && '_blank' === $link['target'] ) {
			$attrs .= ' target="_blank"';
			$rels[] = 'noopener';
			$rels[] = 'noreferrer';
		}

		if ( array() !== $rels ) {
			$attrs .= ' rel="' . esc_attr( implode( ' ', $rels ) ) . '"';
		}

		return $attrs;
	}

	/**
	 * `<img>` for an image value `{id, url, alt}` ('' without a usable URL).
	 * An attachment id wins over the URL and adds width/height.
	 *
	 * @param mixed  $image Image value.
	 * @param string $size  Attachment size.
	 * @param string $class Class attribute value.
	 */
	public static function image( mixed $image, string $size, string $class ): string {
		$image = is_array( $image ) ? $image : array();
		$id    = isset( $image['id'] ) && is_int( $image['id'] ) && $image['id'] > 0 ? $image['id'] : 0;
		$url   = isset( $image['url'] ) && is_string( $image['url'] ) ? SafeUrl::clean( $image['url'] ) : '';
		$alt   = isset( $image['alt'] ) && is_string( $image['alt'] ) ? $image['alt'] : '';
		$dims  = '';

		if ( $id > 0 ) {
			$src = wp_get_attachment_image_src( $id, $size );

			if ( is_array( $src ) && isset( $src[0] ) && is_string( $src[0] ) && '' !== $src[0] ) {
				$url = $src[0];

				if ( ! empty( $src[1] ) && ! empty( $src[2] ) ) {
					$dims = ' width="' . (int) $src[1] . '" height="' . (int) $src[2] . '"';
				}
			}
		}

		$src = SafeUrl::esc( $url );

		if ( '' === $src ) {
			return '';
		}

		return '<img class="' . esc_attr( $class ) . '" src="' . $src . '" alt="' . esc_attr( $alt ) . '"' . $dims . ' loading="lazy" decoding="async">';
	}

	/**
	 * Escaped multi-line plain text: lines joined with `<br>`.
	 */
	public static function lines( string $text ): string {
		$lines = preg_split( '/\r\n|\r|\n/', $text );

		return implode( '<br>', array_map( 'esc_html', is_array( $lines ) ? $lines : array( $text ) ) );
	}
}
