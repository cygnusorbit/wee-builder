<?php
/**
 * The canvas inside the real page: for a post that has its own page on the
 * site, the editor's iframe loads that page (theme header, featured image,
 * sidebar, footer) and only the post content is swapped for the canvas root,
 * so what is edited sits where visitors see it. Posts without a page of
 * their own (templates, parts) keep the bare canvas document. wee-patch-1309.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Canvas;

use WeeBuilder\Admin\EditorPage;
use WeeBuilder\Frontend;

defined( 'ABSPATH' ) || exit;

final class PagePreview {

	/**
	 * The empty canvas root.
	 */
	public const ROOT = '<div id="wee-canvas-root" class="wee-builder"></div>';

	/**
	 * Post being edited.
	 */
	private static int $post_id = 0;

	/**
	 * Whether this post has a page of its own to edit inside.
	 */
	public static function applies( int $post_id ): bool {
		$post = get_post( $post_id );

		if ( ! $post || 'attachment' === $post->post_type || 'trash' === $post->post_status || ! is_post_type_viewable( $post->post_type ) ) {
			return false;
		}

		// The posts page and the shop page list other things, not their own content.
		$lists = array( (int) get_option( 'page_for_posts' ), (int) get_option( 'woocommerce_shop_page_id' ) );

		return (bool) apply_filters( 'wee_builder_canvas_in_page', ! in_array( $post_id, $lists, true ), $post_id );
	}

	/**
	 * Query arguments that open the post's own page, drafts included.
	 *
	 * @return array<string,string|int>
	 */
	public static function args( int $post_id ): array {
		$type = (string) get_post_type( $post_id );
		$args = 'page' === $type ? array( 'page_id' => $post_id ) : array( 'p' => $post_id );

		if ( 'page' !== $type && 'post' !== $type ) {
			$args['post_type'] = $type;
		}

		$args['preview'] = 'true';

		return $args;
	}

	/**
	 * Whether the canvas root has been printed. wee-patch-1387.
	 */
	private static bool $placed = false;

	/**
	 * Query arguments of a page to edit a template in, empty when it has none. wee-patch-1387.
	 *
	 * @return array<string,string|int>
	 */
	public static function host( int $post_id ): array {
		$args = apply_filters( 'wee_builder_canvas_host', array(), $post_id );

		return is_array( $args ) ? $args : array();
	}

	/**
	 * The post or template being edited inside a page, 0 outside the preview.
	 */
	public static function target(): int {
		return self::$post_id;
	}

	/**
	 * The canvas root, for the place where the edited thing is printed.
	 */
	public static function root(): string {
		self::$placed = true;

		return self::ROOT;
	}

	/**
	 * A page that never prints the template still gets a canvas, at its end.
	 */
	public static function fallback_root(): void {
		if ( ! self::$placed ) {
			echo self::root(); // phpcs:ignore WordPress.Security.EscapeOutput -- constant markup.
		}
	}

	/**
	 * Prepare the running page request.
	 *
	 * @param bool $hosted The edited thing is a template shown on this page, not the page itself.
	 */
	public static function start( int $post_id, bool $hosted = false ): void {
		self::$post_id = $post_id;

		remove_action( 'template_redirect', 'redirect_canonical' );

		if ( $hosted ) {
			// The page's own content shows as it does live.
			add_action( 'wp_footer', array( self::class, 'fallback_root' ), 1 );
			add_filter(
				'body_class',
				static function ( $classes ) {
					$classes[] = 'wee-canvas-host';

					return $classes;
				}
			);
		} else {
			remove_filter( 'the_content', array( Frontend::class, 'filter_content' ), 9 );
			add_filter( 'the_content', array( self::class, 'slot' ), 9 );
		}

		add_filter( 'render_block_core/template-part', array( self::class, 'theme_part' ), 20 ); // wee-patch-1386.
		add_filter( 'body_class', array( self::class, 'body_class' ) );
	}

	/**
	 * `the_content` (9): the edited post's content becomes the canvas root.
	 * Filters after this one (featured image, project details) wrap it as
	 * they wrap the live content.
	 *
	 * @param mixed $content Post content.
	 * @return mixed
	 */
	public static function slot( mixed $content ): mixed {
		// Layouts print the post outside the loop, so only the head is left out. wee-patch-1310.
		if ( doing_action( 'wp_head' ) || ! is_main_query() || ! self::is_target( (int) get_the_ID() ) ) {
			return $content;
		}

		return self::root();
	}

	/**
	 * Whether this is the post being edited inside its page right now.
	 */
	public static function is_target( int $post_id ): bool {
		return self::$post_id > 0 && $post_id === self::$post_id;
	}

	/**
	 * wee-patch-1386: attributes that turn a header or footer around the canvas
	 * into an "Edit" button. '' outside the page preview or for other templates.
	 */
	public static function part_attrs( int $template_id ): string {
		if ( self::$post_id <= 0 || $template_id === self::$post_id || ! current_user_can( 'edit_post', $template_id ) ) {
			return '';
		}

		$area = (string) apply_filters( 'wee_builder_part_area', '', $template_id );

		if ( '' === $area ) {
			return '';
		}

		$args = array( 'wee_back' => self::$post_id );
		$type = get_post_type_object( (string) get_post_type( self::$post_id ) );

		if ( $type && $type->public ) {
			$args['wee_preview'] = self::$post_id;
		}

		return self::attrs( $area, add_query_arg( $args, EditorPage::url( $template_id ) ) );
	}

	/**
	 * A header or footer the theme draws itself opens its Global Options section.
	 *
	 * @param mixed $html Template part markup.
	 */
	public static function theme_part( mixed $html ): mixed {
		// wee-patch-1392: never the part that holds the canvas itself.
		if ( ! is_string( $html ) || str_contains( $html, 'data-wee-part' ) || str_contains( $html, 'id="wee-canvas-root"' ) || ! preg_match( '/^\s*<(header|footer)\b/', $html, $found ) ) {
			return $html;
		}

		if ( ! current_user_can( 'manage_options' ) || ! class_exists( '\\WeeCore\\Options\\Page' ) ) {
			return $html;
		}

		$attrs = self::attrs( $found[1], \WeeCore\Options\Page::url() . '#' . $found[1] );

		return (string) preg_replace( '/^(\s*<(?:header|footer))\b/', '$1' . str_replace( array( '\\', '$' ), array( '\\\\', '\\$' ), $attrs ), $html, 1 );
	}

	private static function attrs( string $area, string $url ): string {
		$label = 'footer' === $area ? __( 'Edit Footer', 'wee-builder' ) : __( 'Edit Header', 'wee-builder' );

		return ' data-wee-part="' . esc_attr( $area ) . '" data-wee-url="' . esc_url( $url ) . '" data-wee-label="' . esc_attr( $label ) . '"';
	}

	/**
	 * Canvas classes on the page body.
	 *
	 * @param mixed $classes Body classes.
	 * @return mixed
	 */
	public static function body_class( mixed $classes ): mixed {
		if ( is_array( $classes ) ) {
			array_push( $classes, 'wee-canvas-body', 'wee-canvas-page' );
		}

		return $classes;
	}
}
