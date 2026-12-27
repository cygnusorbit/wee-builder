<?php
/**
 * Frontend: renders Wee-Builder posts and loads their CSS, only there.
 *
 * - `the_content` (priority 9): in the main query's loop, for a post with
 *   Document::is_enabled(), the content is replaced by a fresh render of the
 *   stored tree inside `<div class="wee-builder">`. wpautop is taken off for
 *   that pass (and put back at priority 11) so it cannot add <p> tags to the
 *   builder HTML. Password-protected posts keep WordPress's password form.
 * - CSS: the `wee-builder-frontend` stylesheet plus the document's per-node
 *   CSS. On a singular Wee-Builder page it is enqueued on
 *   `wp_enqueue_scripts` (in the head). When a builder post renders later
 *   (after wp_head, e.g. in a list), the stylesheet is enqueued (printed in
 *   the footer) and the per-node CSS is printed in a `<style>` element just
 *   before the content. Once per post per request.
 * - Global style tokens (Style\GlobalStyles::css(), `:root{--wee-*}`) go
 *   with the first builder post's CSS, once per request.
 * - Scripts: element scripts (Element::scripts(), e.g. the counter) are
 *   enqueued in the footer only when the rendered document uses them.
 * - Pages without a Wee-Builder post load no Wee-Builder CSS or JS.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

use WeeBuilder\Render\Renderer;
use WeeBuilder\Style\GlobalStyles;
use WeeBuilder\Style\GoogleFonts;

defined( 'ABSPATH' ) || exit;

final class Frontend {

	/**
	 * Stylesheet handle.
	 */
	public const HANDLE = 'wee-builder-frontend';

	/**
	 * Post ids whose CSS has been output this request.
	 *
	 * @var array<int,true>
	 */
	private static array $css_done = array();

	/**
	 * Render results per post id this request.
	 *
	 * @var array<int,array{html:string,css:string,scripts:string[]}>
	 */
	private static array $cache = array();

	/**
	 * Whether the global style tokens were output this request.
	 */
	private static bool $tokens_done = false;

	/**
	 * Posts being rendered right now, by id. wee-patch-1424.
	 *
	 * @var array<int,bool>
	 */
	private static array $rendering = array();

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'the_content', array( self::class, 'filter_content' ) ) ) {
			add_filter( 'the_content', array( self::class, 'filter_content' ), 9 );
		}
		if ( false === has_action( 'wp_head', array( self::class, 'print_scheme_script' ) ) ) {
			add_action( 'wp_head', array( self::class, 'print_scheme_script' ), 1 );
		}

		if ( false === has_action( 'wp_enqueue_scripts', array( self::class, 'enqueue_for_queried' ) ) ) {
			add_action( 'wp_enqueue_scripts', array( self::class, 'enqueue_for_queried' ) );
		}
		if ( false === has_action( 'wp_print_styles', array( self::class, 'hoist_imports' ) ) ) {
			add_action( 'wp_print_styles', array( self::class, 'hoist_imports' ), 1 );
		}
	}

	/**
	 * Forget per-request state (tests).
	 */
	public static function reset(): void {
		self::$css_done    = array();
		self::$cache       = array();
		self::$tokens_done = false;
	}

	/**
	 * `wp_head`: apply the visitor's saved light / dark choice before first paint.
	 */
	public static function print_scheme_script(): void {
		if ( ! GlobalStyles::has_dark() ) {
			return;
		}

		echo '<script>try{var t=localStorage.getItem("wee-theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-wee-theme",t)}}catch(e){}</script>' . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static string.
	}

	/**
	 * `wp_enqueue_scripts`: enqueue for the queried post when it is a builder post.
	 */
	public static function enqueue_for_queried(): void {
		if ( ! is_singular() ) {
			return;
		}

		$post_id = (int) get_queried_object_id();

		if ( ! Document::is_enabled( $post_id ) ) {
			return;
		}

		$render = self::rendered( $post_id );
		$css    = self::with_fonts( self::tokens_once() . $render['css'], $render['html'] );

		self::register_style();
		wp_enqueue_style( self::HANDLE );
		self::enqueue_scripts( $render['scripts'] );

		if ( '' !== $css ) {
			wp_add_inline_style( self::HANDLE, $css );
		}

		self::$css_done[ $post_id ] = true;
	}

	/**
	 * `the_content` (9): replace builder posts with a fresh render.
	 *
	 * @param mixed $content Post content.
	 * @return mixed
	 */
	public static function filter_content( mixed $content ): mixed {
		if ( ! in_the_loop() || ! is_main_query() ) {
			return $content;
		}

		$post_id = (int) get_the_ID();

		if ( ! Document::is_enabled( $post_id ) || post_password_required( $post_id ) ) {
			return $content;
		}

		// An element asked for this post's excerpt while the post is rendering:
		// hand back the stored content instead of rendering it again, forever.
		if ( isset( self::$rendering[ $post_id ] ) ) {
			return $content;
		}

		$priority = has_filter( 'the_content', 'wpautop' );

		if ( false !== $priority && $priority > 9 ) {
			remove_filter( 'the_content', 'wpautop', $priority );
			add_filter( 'the_content', array( self::class, 'restore_wpautop' ), $priority + 1 );
		}

		return self::embed( $post_id );
	}

	/**
	 * The markup of a Wee-Builder post, ready to print anywhere (the content
	 * of a page, or a header/footer/template that Pro puts in the theme): its
	 * CSS and scripts are enqueued (or printed next to it after wp_head) once
	 * per request. '' when the post is not a builder post. No wpautop or
	 * password handling: callers decide.
	 *
	 * @param int  $post_id Post id.
	 * @param bool $fresh   Skip the per-request render cache.
	 */
	public static function embed( int $post_id, bool $fresh = false ): string {
		// The editor's page preview: the edited post is the canvas itself. wee-patch-1310.
		if ( Canvas\PagePreview::is_target( $post_id ) ) {
			return Canvas\PagePreview::root(); // wee-patch-1387.
		}

		if ( ! Document::is_enabled( $post_id ) ) {
			return '';
		}

		do_action( 'wee_builder_embedded', $post_id ); // Tools > Debug Bar. wee-patch-1352.

		// $fresh: render again even if this post was rendered earlier in the
		// request (a loop item is shown once per post, with that post's data).
		if ( $fresh ) {
			unset( self::$cache[ $post_id ] );
		}

		$render = self::rendered( $post_id );
		$style  = '';

		self::register_style();
		wp_enqueue_style( self::HANDLE );
		self::enqueue_scripts( $render['scripts'] );

		$css = isset( self::$css_done[ $post_id ] ) ? '' : self::with_fonts( self::tokens_once() . $render['css'], $render['html'] );

		if ( '' !== $css ) {
			// wee-patch-1299: a REST render never prints the head, so keep the CSS next to the markup.
			if ( did_action( 'wp_head' ) || wp_is_serving_rest_request() ) {
				$style = '<style id="wee-builder-css-' . $post_id . '">' . $css . '</style>';
			} else {
				wp_add_inline_style( self::HANDLE, $css );
			}
		}
		self::$css_done[ $post_id ] = true;

		return $style . '<div class="wee-builder"' . Canvas\PagePreview::part_attrs( $post_id ) . '>' . $render['html'] . '</div>';
	}

	/**
	 * Put wpautop back after a builder post's content pass.
	 *
	 * @param mixed $content Content.
	 * @return mixed
	 */
	public static function restore_wpautop( mixed $content ): mixed {
		$current = has_filter( 'the_content', array( self::class, 'restore_wpautop' ) );

		if ( false !== $current ) {
			remove_filter( 'the_content', array( self::class, 'restore_wpautop' ), $current );
			add_filter( 'the_content', 'wpautop', $current - 1 );
		}

		return $content;
	}

	/**
	 * Register (lazily) the frontend stylesheet.
	 */
	/**
	 * Assets for a rail printed outside the document tree (Page settings > Section rail).
	 *
	 * @param string[] $handles Script handles.
	 * @return string Token CSS (empty when already printed).
	 */
	public static function boot_assets( array $handles ): string {
		self::register_style();
		wp_enqueue_style( self::HANDLE );
		self::enqueue_scripts( $handles );

		return self::with_fonts( self::tokens_once() );
	}

	/**
	 * Moves every Google Fonts `@import` of the inline CSS chunks to the front: browsers ignore an `@import` that follows other rules.
	 */
	public static function hoist_imports(): void {
		$styles = wp_styles();
		$after  = $styles->get_data( self::HANDLE, 'after' );

		if ( ! is_array( $after ) || count( $after ) < 2 ) {
			return;
		}

		$imports = array();
		$rest    = array();

		foreach ( $after as $chunk ) {
			$rest[] = is_string( $chunk ) ? (string) preg_replace_callback(
				'/@import url\("https:\/\/fonts\.googleapis\.com[^"]*"\);/',
				static function ( array $m ) use ( &$imports ): string {
					$imports[ $m[0] ] = true;
					return '';
				},
				$chunk
			) : $chunk;
		}

		if ( array() !== $imports ) {
			$styles->add_data( self::HANDLE, 'after', array_merge( array( implode( '', array_keys( $imports ) ) ), $rest ) );
		}
	}

	public static function register_style(): void {
		if ( wp_style_is( self::HANDLE, 'registered' ) ) {
			return;
		}

		wp_register_style(
			self::HANDLE,
			plugins_url( 'assets/frontend.css', WEE_BUILDER_FILE ),
			array(),
			WEE_BUILDER_VERSION . ( is_readable( WEE_BUILDER_PATH . 'assets/frontend.css' ) ? '.' . (string) filemtime( WEE_BUILDER_PATH . 'assets/frontend.css' ) : '' )
		);
	}

	/**
	 * The CSS with the `@import` of the Google Fonts it uses in front.
	 *
	 * @param string $css CSS.
	 */
	private static function with_fonts( string $css, string $html = '' ): string {
		return GoogleFonts::import( $css . GoogleFonts::inline( $html ) ) . $css; // wee-patch-1311.
	}

	/**
	 * The global style tokens the first time they are asked for in a
	 * request, '' afterwards.
	 */
	private static function tokens_once(): string {
		if ( self::$tokens_done ) {
			return '';
		}

		self::$tokens_done = true;

		return GlobalStyles::css();
	}

	/**
	 * Enqueue element scripts (registered by Assets) by handle.
	 *
	 * @param string[] $handles Script handles.
	 */
	private static function enqueue_scripts( array $handles ): void {
		if ( array() === $handles ) {
			return;
		}

		Assets::register();

		foreach ( $handles as $handle ) {
			if ( wp_script_is( $handle, 'registered' ) ) {
				wp_enqueue_script( $handle );
			}
		}
	}

	/**
	 * Cached render of a post.
	 *
	 * @return array{html:string,css:string,scripts:string[]}
	 */
	private static function rendered( int $post_id ): array {
		if ( ! isset( self::$cache[ $post_id ] ) ) {
			$renderer                    = new Renderer();
			self::$rendering[ $post_id ] = true;
			try {
				$render = $renderer->render_with_css( Document::load( $post_id ) );
			} finally {
				unset( self::$rendering[ $post_id ] );
			}
			$render['scripts']       = $renderer->scripts();
			self::$cache[ $post_id ] = $render;
		}

		return self::$cache[ $post_id ];
	}
}
