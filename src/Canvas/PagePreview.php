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
	 * Prepare the running page request.
	 */
	public static function start( int $post_id ): void {
		self::$post_id = $post_id;

		remove_action( 'template_redirect', 'redirect_canonical' );
		remove_filter( 'the_content', array( Frontend::class, 'filter_content' ), 9 );
		add_filter( 'the_content', array( self::class, 'slot' ), 9 );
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

		return self::ROOT;
	}

	/**
	 * Whether this is the post being edited inside its page right now.
	 */
	public static function is_target( int $post_id ): bool {
		return self::$post_id > 0 && $post_id === self::$post_id;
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
