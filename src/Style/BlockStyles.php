<?php
/**
 * Render-time block styles and conditional frontend assets.
 *
 * For every rendered `wee/*` block this filter:
 *  - adds a stable hashed class (derived from the block name, `weeStyle` and
 *    `weeAdvanced.hideOn`) plus the sanitized `weeAdvanced.cssId` and
 *    `weeAdvanced.cssClass` to the block's first tag;
 *  - compiles the styles with Compiler (which already rejects unsafe values and
 *    selectors) and prints each class's CSS once per request;
 *  - enqueues the `wee-builder-frontend` stylesheet.
 *
 * Nothing is enqueued globally: the handle is only registered on
 * `wp_enqueue_scripts` and is enqueued when a `wee/*` block renders, so pages
 * without such a block load no Wee-Builder CSS.
 *
 * Block themes render blocks before `wp_head`, so the render filter can run
 * before `wp_enqueue_scripts`. The handle is therefore also registered lazily.
 * Before `wp_head` the CSS goes through wp_add_inline_style(); afterwards it is
 * prepended to the block's HTML as a `<style>` element.
 *
 * Output with no tag at all (empty or text only) is returned unchanged and does
 * not enqueue the handle: there is nothing to style. Leading `<style>` elements
 * (from nested wee/* blocks) are skipped when choosing the tag that receives the
 * class and id.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Style;

use WP_HTML_Tag_Processor;

defined( 'ABSPATH' ) || exit;

final class BlockStyles {

	/**
	 * Stylesheet handle.
	 */
	public const HANDLE = 'wee-builder-frontend';

	/**
	 * Block name prefix handled here.
	 */
	private const NAMESPACE_PREFIX = 'wee/';

	/**
	 * Devices accepted in `weeAdvanced.hideOn`.
	 *
	 * @var string[]
	 */
	private const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * Classes whose CSS went through wp_add_inline_style() (pre-wp_head path).
	 * That data lives on the handle, so it survives discarded HTML.
	 *
	 * @var array<string,true>
	 */
	private static array $emitted = array();

	/**
	 * Classes whose `<style>` tag was prepended since the last `the_content`
	 * pass started. Cleared at the start of every `the_content` so a discarded
	 * earlier render cannot suppress the CSS in the real one.
	 *
	 * @var array<string,true>
	 */
	private static array $emitted_tag = array();

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'render_block', array( self::class, 'filter_render_block' ) ) ) {
			add_filter( 'render_block', array( self::class, 'filter_render_block' ), 10, 2 );
		}
		if ( false === has_filter( 'the_content', array( self::class, 'reset_tag_registry' ) ) ) {
			add_filter( 'the_content', array( self::class, 'reset_tag_registry' ), 1 );
		}
		if ( false === has_action( 'wp_enqueue_scripts', array( self::class, 'register_style' ) ) ) {
			add_action( 'wp_enqueue_scripts', array( self::class, 'register_style' ) );
		}
	}

	/**
	 * Forget which classes were emitted (for tests).
	 */
	public static function reset(): void {
		self::$emitted     = array();
		self::$emitted_tag = array();
	}

	/**
	 * `the_content` (priority 1) callback: forget which `<style>` tags were
	 * emitted, so each content pass dedupes on its own. Returns content as is.
	 *
	 * @param mixed $content Post content.
	 * @return mixed
	 */
	public static function reset_tag_registry( mixed $content ): mixed {
		self::$emitted_tag = array();
		return $content;
	}

	/**
	 * Register the frontend stylesheet if it is not registered yet.
	 * Registers only; never enqueues.
	 */
	public static function register_style(): void {
		if ( wp_style_is( self::HANDLE, 'registered' ) ) {
			return;
		}

		wp_register_style(
			self::HANDLE,
			plugins_url( 'assets/frontend.css', WEE_BUILDER_FILE ),
			array(),
			WEE_BUILDER_VERSION
		);
	}

	/**
	 * Stable class for a block's style and visibility settings.
	 *
	 * @param string       $block_name Block name, e.g. `wee/heading`.
	 * @param array<mixed> $attrs      Block attributes; odd shapes are tolerated.
	 */
	public static function class_for( string $block_name, array $attrs ): string {
		$style    = $attrs['weeStyle'] ?? array();
		$advanced = $attrs['weeAdvanced'] ?? null;
		$hide_on  = is_array( $advanced ) && isset( $advanced['hideOn'] ) ? $advanced['hideOn'] : array();
		$encoded  = wp_json_encode(
			array(
				's' => $style,
				'h' => $hide_on,
			)
		);

		return 'wee-' . substr( md5( $block_name . (string) $encoded ), 0, 8 );
	}

	/**
	 * `render_block` filter for `wee/*` blocks.
	 *
	 * @param string       $html  Rendered block HTML.
	 * @param array<mixed> $block Parsed block.
	 */
	public static function filter_render_block( string $html, array $block ): string {
		$name = $block['blockName'] ?? null;

		if ( ! is_string( $name ) || 0 !== strpos( $name, self::NAMESPACE_PREFIX ) || '' === trim( $html ) ) {
			return $html;
		}

		$processor = new WP_HTML_Tag_Processor( $html );

		do {
			if ( ! $processor->next_tag() ) {
				return $html;
			}
		} while ( 'STYLE' === $processor->get_tag() );

		$attrs    = isset( $block['attrs'] ) && is_array( $block['attrs'] ) ? $block['attrs'] : array();
		$advanced = isset( $attrs['weeAdvanced'] ) && is_array( $attrs['weeAdvanced'] ) ? $attrs['weeAdvanced'] : array();
		$changed  = false;

		self::enqueue();

		$class = self::class_for( $name, $attrs );
		$css   = self::css_for( $class, $attrs, $advanced );

		if ( '' !== $css ) {
			$processor->add_class( $class );
			$changed = true;
		}

		foreach ( self::extra_classes( $advanced ) as $extra ) {
			$processor->add_class( $extra );
			$changed = true;
		}

		$id = self::sanitize_id( $advanced['cssId'] ?? '' );

		$current_id = $processor->get_attribute( 'id' );

		if ( '' !== $id && ( null === $current_id || '' === $current_id ) ) {
			$processor->set_attribute( 'id', $id );
			$changed = true;
		}

		$prefix = '';

		if ( '' !== $css ) {
			if ( ! did_action( 'wp_head' ) ) {
				if ( ! isset( self::$emitted[ $class ] ) ) {
					self::$emitted[ $class ] = true;
					wp_add_inline_style( self::HANDLE, $css );
				}
			} elseif ( ! isset( self::$emitted[ $class ] ) && ! isset( self::$emitted_tag[ $class ] ) ) {
				self::$emitted_tag[ $class ] = true;
				$prefix                      = '<style>' . $css . '</style>';
			}
		}

		return $changed ? $prefix . $processor->get_updated_html() : $prefix . $html;
	}

	/**
	 * Register (lazily) and enqueue the frontend stylesheet.
	 */
	private static function enqueue(): void {
		self::register_style();
		wp_enqueue_style( self::HANDLE );
	}

	/**
	 * Compiled CSS (style plus visibility) for a class, or '' when there is none
	 * or when it could close a `<style>` element.
	 *
	 * @param string       $class    Hashed class.
	 * @param array<mixed> $attrs    Block attributes.
	 * @param array<mixed> $advanced `weeAdvanced` attribute (already an array).
	 */
	private static function css_for( string $class, array $attrs, array $advanced ): string {
		$selector = '.' . $class;
		$devices  = array();

		if ( isset( $advanced['hideOn'] ) && is_array( $advanced['hideOn'] ) ) {
			foreach ( $advanced['hideOn'] as $device ) {
				if ( is_string( $device ) && in_array( $device, self::DEVICES, true ) ) {
					$devices[] = $device;
				}
			}
		}

		$css = Compiler::compile( $selector, $attrs['weeStyle'] ?? array() ) . Compiler::hide( $selector, $devices );

		// The compiler cannot emit "<"; assert it anyway before CSS can reach a <style> element.
		if ( str_contains( $css, '<' ) ) {
			return '';
		}

		return $css;
	}

	/**
	 * Sanitized classes from `weeAdvanced.cssClass`.
	 *
	 * @param array<mixed> $advanced `weeAdvanced` attribute.
	 * @return string[]
	 */
	private static function extra_classes( array $advanced ): array {
		$raw = $advanced['cssClass'] ?? '';

		if ( ! is_string( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( (array) preg_split( '/\s+/', trim( $raw ), -1, PREG_SPLIT_NO_EMPTY ) as $part ) {
			$clean = sanitize_html_class( (string) $part );

			if ( '' !== $clean ) {
				$out[] = $clean;
			}
		}

		return $out;
	}

	/**
	 * Keep only [A-Za-z0-9_-] from an id.
	 *
	 * @param mixed $raw Raw id.
	 */
	private static function sanitize_id( mixed $raw ): string {
		if ( ! is_string( $raw ) ) {
			return '';
		}

		return (string) preg_replace( '/[^A-Za-z0-9_-]/', '', $raw );
	}
}
