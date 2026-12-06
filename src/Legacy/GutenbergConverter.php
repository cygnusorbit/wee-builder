<?php
/**
 * Converts pages built with the old Gutenberg blocks (`wee/*`, and the plain
 * core blocks around them) into a Wee-Builder document.
 *
 * Nothing is changed in the database here: convert() reads `post_content` and
 * returns a normalized tree. The editor shows it as an unsaved document; the
 * old content stays in the post until the page is saved, and Document::save()
 * keeps a copy of it in the post meta `_wee_legacy_content` first.
 *
 * Mapping (attribute values come from the saved markup, as the old blocks
 * stored them there; `weeStyle` and `weeAdvanced` carry over as `style` and
 * `advanced`):
 *
 *   wee/container            container (tag, contentWidth), its children
 *   wee/heading              heading (text without markup, level)
 *   wee/text                 text (html)
 *   wee/button               button (text, url, target, rel)
 *   wee/image                image
 *   wee/icon                 icon (slug)
 *   wee/divider, wee/spacer  divider, spacer
 *   core/paragraph, core/heading, core/image, core/button, core/separator,
 *   core/spacer              text, heading, image, button, divider, spacer
 *   core/group, core/columns, core/column, core/buttons, ...
 *                            their children, one after the other (the layout
 *                            of the wrapper is lost: counted as approximated)
 *   any other block, or loose HTML
 *                            a text element with the block's inline markup
 *                            (counted as approximated)
 *
 * Elements that are not in a container are put into new containers (the root
 * of a document holds containers only); Model\Tree puts them in columns.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Legacy;

use WeeBuilder\Model\Tree;

defined( 'ABSPATH' ) || exit;

final class GutenbergConverter {

	/**
	 * What every old block's comment starts with.
	 */
	public const MARKER = '<!-- wp:wee/';

	/**
	 * Wrapper blocks whose children are used and whose own layout is dropped.
	 *
	 * @var string[]
	 */
	private const WRAPPERS = array( 'core/group', 'core/columns', 'core/column', 'core/buttons', 'core/cover', 'core/row', 'core/stack' );

	/**
	 * Whether the content holds blocks of the old builder.
	 */
	public static function has_legacy( string $content ): bool {
		return str_contains( $content, self::MARKER );
	}

	/**
	 * Convert content.
	 *
	 * @param string $content Post content with block comments.
	 * @return array{tree:array{version:int,root:array<int,array<string,mixed>>},blocks:int,approximated:int}
	 */
	public static function convert( string $content ): array {
		$stats = array(
			'blocks'       => 0,
			'approximated' => 0,
		);
		$nodes = self::nodes( parse_blocks( $content ), $stats );
		$root  = array();
		$loose = array();

		foreach ( $nodes as $node ) {
			if ( 'container' === $node['type'] ) {
				if ( array() !== $loose ) {
					$root[] = self::node( 'container', array(), array(), array(), $loose );
					$loose  = array();
				}
				$root[] = $node;
			} else {
				$loose[] = $node;
			}
		}

		if ( array() !== $loose ) {
			$root[] = self::node( 'container', array(), array(), array(), $loose );
		}

		return array(
			'tree'         => ( new Tree() )->normalize(
				array(
					'version' => Tree::VERSION,
					'root'    => $root,
				)
			),
			'blocks'       => $stats['blocks'],
			'approximated' => $stats['approximated'],
		);
	}

	/**
	 * A node array.
	 *
	 * @param string                           $type     Element type.
	 * @param array<string,mixed>              $content  Content.
	 * @param array<string,mixed>              $style    Style.
	 * @param array<string,mixed>              $advanced Advanced.
	 * @param array<int,array<string,mixed>>   $children Children.
	 * @return array<string,mixed>
	 */
	private static function node( string $type, array $content, array $style, array $advanced, array $children = array() ): array {
		return array(
			'type'     => $type,
			'content'  => $content,
			'style'    => $style,
			'advanced' => $advanced,
			'children' => $children,
		);
	}

	/**
	 * Convert a list of parsed blocks.
	 *
	 * @param array<int,array<string,mixed>> $blocks Blocks.
	 * @param array{blocks:int,approximated:int} $stats Counters (by reference).
	 * @return array<int,array<string,mixed>>
	 */
	private static function nodes( array $blocks, array &$stats ): array {
		$out = array();

		foreach ( $blocks as $block ) {
			$name  = isset( $block['blockName'] ) && is_string( $block['blockName'] ) ? $block['blockName'] : '';
			$attrs = isset( $block['attrs'] ) && is_array( $block['attrs'] ) ? $block['attrs'] : array();
			$html  = isset( $block['innerHTML'] ) && is_string( $block['innerHTML'] ) ? $block['innerHTML'] : '';
			$inner = isset( $block['innerBlocks'] ) && is_array( $block['innerBlocks'] ) ? $block['innerBlocks'] : array();
			$style = isset( $attrs['weeStyle'] ) && is_array( $attrs['weeStyle'] ) ? $attrs['weeStyle'] : array();
			$adv   = isset( $attrs['weeAdvanced'] ) && is_array( $attrs['weeAdvanced'] ) ? $attrs['weeAdvanced'] : array();

			if ( '' === $name ) {
				if ( '' !== trim( wp_strip_all_tags( $html ) ) ) {
					++$stats['approximated'];
					$out[] = self::node( 'text', array( 'html' => trim( $html ) ), array(), array() );
				}
				continue;
			}

			++$stats['blocks'];

			switch ( $name ) {
				case 'wee/container':
					$tag   = isset( $attrs['tag'] ) && is_string( $attrs['tag'] ) ? $attrs['tag'] : 'div';
					$width = isset( $attrs['contentWidth'] ) && is_string( $attrs['contentWidth'] ) ? $attrs['contentWidth'] : 'boxed';
					$out[] = self::node( 'container', array( 'tag' => $tag, 'contentWidth' => $width ), $style, $adv, self::nodes( $inner, $stats ) );
					break;

				case 'wee/heading':
				case 'core/heading':
					$out[] = self::heading( $html, $attrs, $style, $adv );
					break;

				case 'wee/text':
				case 'core/paragraph':
					$out[] = self::node( 'text', array( 'html' => self::inner( $html, 'p' ) ), $style, $adv );
					break;

				case 'wee/button':
				case 'core/button':
					$out[] = self::button( $html, $attrs, $style, $adv );
					break;

				case 'wee/image':
				case 'core/image':
					$out[] = self::image( $html, $attrs, $style, $adv );
					break;

				case 'wee/icon':
					$out[] = self::node( 'icon', array( 'slug' => isset( $attrs['slug'] ) && is_string( $attrs['slug'] ) ? $attrs['slug'] : '' ), $style, $adv );
					break;

				case 'wee/divider':
				case 'core/separator':
					$out[] = self::node( 'divider', array(), $style, $adv );
					break;

				case 'wee/spacer':
				case 'core/spacer':
					$out[] = self::node( 'spacer', array(), $style, $adv );
					break;

				default:
					if ( in_array( $name, self::WRAPPERS, true ) || array() !== $inner ) {
						++$stats['approximated'];
						$out = array_merge( $out, self::nodes( $inner, $stats ) );
					} elseif ( '' !== trim( wp_strip_all_tags( $html ) ) ) {
						++$stats['approximated'];
						$out[] = self::node( 'text', array( 'html' => trim( $html ) ), array(), array() );
					}
			}
		}

		return $out;
	}

	/**
	 * The inner HTML of the first `<$tag>` in the markup ('' when none).
	 */
	private static function inner( string $html, string $tag ): string {
		return 1 === preg_match( '~<' . $tag . '\b[^>]*>(.*)</' . $tag . '>~s', $html, $m ) ? $m[1] : '';
	}

	/**
	 * Attribute value of the first tag in the markup, decoded ('' when none).
	 */
	private static function attr( string $tag_html, string $name ): string {
		return 1 === preg_match( '~\s' . preg_quote( $name, '~' ) . '="([^"]*)"~', $tag_html, $m ) ? html_entity_decode( $m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8' ) : '';
	}

	/**
	 * Plain text of markup.
	 */
	private static function plain( string $html ): string {
		return trim( html_entity_decode( wp_strip_all_tags( $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
	}

	/**
	 * @param array<string,mixed> $attrs Attributes.
	 * @param array<string,mixed> $style Style.
	 * @param array<string,mixed> $adv   Advanced.
	 * @return array<string,mixed>
	 */
	private static function heading( string $html, array $attrs, array $style, array $adv ): array {
		$level = isset( $attrs['level'] ) && is_numeric( $attrs['level'] ) ? (int) $attrs['level'] : 2;
		$text  = '';

		if ( 1 === preg_match( '~<h([1-6])\b[^>]*>(.*)</h\1>~s', $html, $m ) ) {
			$level = (int) $m[1];
			$text  = self::plain( $m[2] );
		}

		return self::node( 'heading', array( 'text' => $text, 'level' => (string) max( 1, min( 6, $level ) ) ), $style, $adv );
	}

	/**
	 * @param array<string,mixed> $attrs Attributes.
	 * @param array<string,mixed> $style Style.
	 * @param array<string,mixed> $adv   Advanced.
	 * @return array<string,mixed>
	 */
	private static function button( string $html, array $attrs, array $style, array $adv ): array {
		$link = 1 === preg_match( '~<a\b([^>]*)>(.*)</a>~s', $html, $m ) ? $m : array( '', '', '' );
		$rel  = ' ' . strtolower( self::attr( ' ' . $link[1], 'rel' ) ) . ' ';
		$pick = '';

		foreach ( array( 'nofollow', 'sponsored', 'ugc' ) as $token ) {
			if ( '' === $pick && str_contains( $rel, ' ' . $token . ' ' ) ) {
				$pick = $token;
			}
		}

		$url = self::attr( ' ' . $link[1], 'href' );

		return self::node(
			'button',
			array(
				'text'   => self::plain( $link[2] ),
				'url'    => '' !== $url ? $url : ( isset( $attrs['url'] ) && is_string( $attrs['url'] ) ? $attrs['url'] : '' ),
				'target' => '_blank' === self::attr( ' ' . $link[1], 'target' ),
				'rel'    => $pick,
			),
			$style,
			$adv
		);
	}

	/**
	 * @param array<string,mixed> $attrs Attributes.
	 * @param array<string,mixed> $style Style.
	 * @param array<string,mixed> $adv   Advanced.
	 * @return array<string,mixed>
	 */
	private static function image( string $html, array $attrs, array $style, array $adv ): array {
		$tag = 1 === preg_match( '~<img\b([^>]*)>~s', $html, $m ) ? ' ' . $m[1] : '';
		$id  = isset( $attrs['id'] ) && is_numeric( $attrs['id'] ) ? (int) $attrs['id'] : 0;

		return self::node(
			'image',
			array(
				'image' => array(
					'id'  => $id,
					'url' => self::attr( $tag, 'src' ),
					'alt' => self::attr( $tag, 'alt' ),
				),
			),
			$style,
			$adv
		);
	}
}
