<?php
/**
 * Document storage: the builder tree of one post.
 *
 * - `_wee_data`    post meta: the normalized tree as JSON.
 * - `_wee_enabled` post meta: '1' when the post is built with Wee-Builder.
 * - `_wee_legacy_content` post meta: the old Gutenberg block content of a
 *   converted page, kept once at its first save (Legacy\GutenbergConverter).
 * - post_content:  the rendered HTML wrapped in `<!-- wee-builder -->` ...
 *   `<!-- /wee-builder -->`, so the text stays visible when the plugin is
 *   deactivated (the live page is rendered fresh by Frontend).
 *
 * save() writes post_content with wp_update_post(). For users with
 * `unfiltered_html` the content kses filters are removed for that one update
 * and restored right after (the HTML is our own escaped output); for other
 * users kses applies as usual, with the small SVG subset of our icons added
 * for that one update (Support\FallbackKses), so the fallback copy keeps
 * its icons.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

use WeeBuilder\Legacy\GutenbergConverter;
use WeeBuilder\Model\Tree;
use WeeBuilder\Render\Renderer;
use WeeBuilder\Support\FallbackKses;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class Document {

	/**
	 * Meta key of the JSON tree.
	 */
	public const META_DATA = '_wee_data';

	/**
	 * Meta key of the enabled flag.
	 */
	public const META_ENABLED = '_wee_enabled';

	/**
	 * Meta key of the old block content kept when a converted page is first saved.
	 */
	public const META_LEGACY = '_wee_legacy_content';

	/**
	 * Comment markers around the stored HTML.
	 */
	public const OPEN  = '<!-- wee-builder -->';
	public const CLOSE = '<!-- /wee-builder -->';

	/**
	 * The stored tree, normalized (an empty document when there is none).
	 *
	 * @return array{version:int,root:array<int,array<string,mixed>>}
	 */
	public static function load( int $post_id ): array {
		if ( $post_id <= 0 ) {
			return Tree::empty();
		}

		$raw = get_post_meta( $post_id, self::META_DATA, true );

		if ( ! is_string( $raw ) || '' === $raw ) {
			return Tree::empty();
		}

		return ( new Tree() )->seed( 'p' . $post_id )->normalize( $raw );
	}

	/**
	 * The conversion of a page built with the old Gutenberg blocks, or null.
	 *
	 * Only for a post that is not built with Wee-Builder yet, has no stored
	 * tree and whose content has old `wee/*` blocks. Nothing is stored.
	 *
	 * @return array{tree:array{version:int,root:array<int,array<string,mixed>>},blocks:int,approximated:int}|null
	 */
	public static function legacy( int $post_id ): ?array {
		$post = $post_id > 0 ? get_post( $post_id ) : null;

		if ( ! $post || self::is_enabled( $post_id ) || array() !== self::load( $post_id )['root'] || ! GutenbergConverter::has_legacy( (string) $post->post_content ) ) {
			return null;
		}

		$converted = GutenbergConverter::convert( (string) $post->post_content );

		return array() === $converted['tree']['root'] ? null : $converted;
	}

	/**
	 * Normalize and store a tree, render it into post_content and enable the
	 * builder for the post.
	 *
	 * @param int   $post_id Post id.
	 * @param mixed $tree    Raw tree (array or JSON string).
	 * @return array{version:int,root:array<int,array<string,mixed>>}|WP_Error The stored tree.
	 */
	public static function save( int $post_id, mixed $tree ): array|WP_Error {
		$post = $post_id > 0 ? get_post( $post_id ) : null;

		if ( ! $post ) {
			return new WP_Error( 'wee_builder_invalid_post', __( 'Invalid post ID.', 'wee-builder' ), array( 'status' => 404 ) );
		}

		// Safe Mode leaves other plugins' elements unregistered; saving would delete them.
		if ( Tools\SafeMode::is_on() && self::has_unregistered( $post_id ) ) {
			return new WP_Error( 'wee_builder_safe_mode', __( 'Not saved: this page uses elements from a plugin that Safe Mode switched off. Turn Safe Mode off in Tools, then save.', 'wee-builder' ), array( 'status' => 409 ) );
		}

		$normalized = ( new Tree() )->seed( 'p' . $post_id )->normalize( $tree );
		$json       = wp_json_encode( $normalized );

		if ( ! is_string( $json ) ) {
			return new WP_Error( 'wee_builder_encode', __( 'The document could not be encoded.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		// First save of a converted page: keep the old block content once.
		if ( ! self::is_enabled( $post_id ) && GutenbergConverter::has_legacy( (string) $post->post_content ) && '' === (string) get_post_meta( $post_id, self::META_LEGACY, true ) ) {
			update_post_meta( $post_id, self::META_LEGACY, wp_slash( (string) $post->post_content ) );
		}

		$html    = ( new Renderer() )->render( $normalized );
		$content = self::OPEN . $html . self::CLOSE;
		$restore = false;

		if ( current_user_can( 'unfiltered_html' ) && false !== has_filter( 'content_save_pre', 'wp_filter_post_kses' ) ) {
			kses_remove_filters();
			$restore = true;
		}

		try {
			$update = static fn() => wp_update_post(
				array(
					'ID'           => $post_id,
					'post_content' => wp_slash( $content ),
				),
				true
			);
			$result = $restore ? $update() : FallbackKses::during( $update );
		} finally {
			if ( $restore ) {
				kses_init_filters();
			}
		}

		if ( $result instanceof WP_Error ) {
			return $result;
		}

		update_post_meta( $post_id, self::META_DATA, wp_slash( $json ) );
		update_post_meta( $post_id, self::META_ENABLED, '1' );

		return $normalized;
	}

	/**
	 * Whether the stored tree holds an element type that is not registered now.
	 */
	private static function has_unregistered( int $post_id ): bool {
		$stored = json_decode( (string) get_post_meta( $post_id, self::META_DATA, true ), true );

		if ( ! is_array( $stored ) ) {
			return false;
		}

		$registry = Elements\Registry::instance();
		$found    = false;

		Tree::walk(
			$stored,
			static function ( array $node ) use ( $registry, &$found ): void {
				$type  = isset( $node['type'] ) && is_string( $node['type'] ) ? $node['type'] : '';
				$found = $found || ( '' !== $type && ! $registry->has( $type ) );
			}
		);

		return $found;
	}

	/**
	 * Whether the post is built with Wee-Builder.
	 */
	public static function is_enabled( int $post_id ): bool {
		return $post_id > 0 && '1' === get_post_meta( $post_id, self::META_ENABLED, true );
	}
}
