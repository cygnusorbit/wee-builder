<?php
/**
 * Template library: saved templates (the `wee_template` post type) and the
 * bundled starter sections (Templates\Starters).
 *
 * Every tree goes through Model\Tree (and so Model\Sanitizer) before it is
 * stored or returned. Node ids are regenerated when a template is created
 * (the stored ids never repeat the source page's ids); the editor gives the
 * nodes fresh ids again on every insert, so inserting a template twice
 * never duplicates ids.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Templates;

use WeeBuilder\Document;
use WeeBuilder\Model\Tree;
use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class Library {

	/**
	 * Most saved templates listed.
	 */
	public const MAX_LIST = 200;

	/**
	 * Longest template name.
	 */
	public const MAX_TITLE = 120;

	/**
	 * Most element types in a list preview.
	 */
	public const PREVIEW_TYPES = 8;

	/**
	 * Saved templates, newest first, without their trees.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function all(): array {
		$posts = get_posts(
			array(
				'post_type'        => PostType::NAME,
				'post_status'      => 'publish',
				'numberposts'      => self::MAX_LIST,
				'orderby'          => 'date',
				'order'            => 'DESC',
				'no_found_rows'    => true,
				'suppress_filters' => true,
			)
		);
		$out   = array();

		foreach ( $posts as $post ) {
			if ( $post instanceof WP_Post ) {
				$out[] = self::summary( $post );
			}
		}

		return $out;
	}

	/**
	 * A saved template post, or null.
	 */
	public static function post( int $id ): ?WP_Post {
		$post = $id > 0 ? get_post( $id ) : null;

		return $post instanceof WP_Post && PostType::NAME === $post->post_type && 'publish' === $post->post_status ? $post : null;
	}

	/**
	 * One saved template with its tree, or null.
	 *
	 * @return array<string,mixed>|null
	 */
	public static function get( int $id ): ?array {
		$post = self::post( $id );

		if ( null === $post ) {
			return null;
		}

		return self::summary( $post ) + array( 'tree' => self::tree( $post ) );
	}

	/**
	 * Create a template.
	 *
	 * @param mixed $title Name.
	 * @param mixed $kind  `section` (default) or `page`.
	 * @param mixed $tree  Document tree.
	 * @return array<string,mixed>|WP_Error The new template (with its tree).
	 */
	public static function create( mixed $title, mixed $kind, mixed $tree ): array|WP_Error {
		$title = is_string( $title ) ? trim( sanitize_text_field( $title ) ) : '';
		$title = function_exists( 'mb_substr' ) ? mb_substr( $title, 0, self::MAX_TITLE ) : substr( $title, 0, self::MAX_TITLE );

		if ( '' === $title ) {
			return new WP_Error( 'wee_builder_template_title', __( 'Give the template a name.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$kind       = is_string( $kind ) && in_array( $kind, PostType::KINDS, true ) ? $kind : 'section';
		$normalized = self::prepare( $tree, $kind );

		if ( array() === $normalized['root'] ) {
			return new WP_Error( 'wee_builder_template_empty', __( 'The template has no container to save.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$json = wp_json_encode( $normalized );

		if ( ! is_string( $json ) ) {
			return new WP_Error( 'wee_builder_encode', __( 'The template could not be encoded.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		$id = wp_insert_post(
			array(
				'post_type'    => PostType::NAME,
				'post_status'  => 'publish',
				'post_title'   => wp_slash( $title ),
				'post_content' => '',
				'post_author'  => get_current_user_id(),
			),
			true
		);

		if ( $id instanceof WP_Error ) {
			return $id;
		}

		update_post_meta( (int) $id, Document::META_DATA, wp_slash( $json ) );
		update_post_meta( (int) $id, PostType::META_KIND, $kind );

		return self::get( (int) $id ) ?? new WP_Error( 'wee_builder_template_missing', __( 'The template could not be saved.', 'wee-builder' ), array( 'status' => 500 ) );
	}

	/**
	 * Delete a template for good (templates have no trash).
	 */
	public static function delete( int $id ): bool {
		if ( null === self::post( $id ) ) {
			return false;
		}

		wp_delete_post( $id, true );

		return null === get_post( $id );
	}

	/**
	 * Normalize a tree for storage: ids removed (Model\Tree assigns new
	 * ones), a section keeps its first container only.
	 *
	 * @param mixed  $tree Raw tree.
	 * @param string $kind Kind.
	 * @return array{version:int,root:array<int,array<string,mixed>>}
	 */
	public static function prepare( mixed $tree, string $kind ): array {
		if ( is_string( $tree ) ) {
			$tree = json_decode( $tree, true );
		}

		$root = is_array( $tree ) && isset( $tree['root'] ) && is_array( $tree['root'] ) ? self::strip_ids( $tree['root'] ) : array();
		$out  = ( new Tree() )->normalize(
			array(
				'version' => Tree::VERSION,
				'root'    => $root,
			)
		);

		if ( 'section' === $kind ) {
			$out['root'] = array_slice( $out['root'], 0, 1 );
		}

		return $out;
	}

	/**
	 * Nodes without their `id` keys (recursively).
	 *
	 * @param array<mixed> $nodes Raw nodes.
	 * @return array<mixed>
	 */
	public static function strip_ids( array $nodes ): array {
		$out = array();

		foreach ( $nodes as $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}

			unset( $node['id'] );

			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				$node['children'] = self::strip_ids( $node['children'] );
			}

			$out[] = $node;
		}

		return $out;
	}

	/**
	 * The first element types of a tree in document order (each once,
	 * containers and columns left out unless there is nothing else).
	 *
	 * @param array<string,mixed> $tree Normalized tree.
	 * @return string[]
	 */
	public static function preview( array $tree ): array {
		$types  = array();
		$layout = array();

		Tree::walk(
			$tree,
			static function ( array $node ) use ( &$types, &$layout ): void {
				$type = isset( $node['type'] ) && is_string( $node['type'] ) ? $node['type'] : '';
				if ( in_array( $type, array( 'container', 'column' ), true ) ) {
					$layout[ $type ] = true;
				} elseif ( '' !== $type && ! in_array( $type, $types, true ) ) {
					$types[] = $type;
				}
			}
		);

		return array_slice( array() !== $types ? $types : array_keys( $layout ), 0, self::PREVIEW_TYPES );
	}

	/**
	 * The stored tree of a template post, normalized.
	 *
	 * @return array{version:int,root:array<int,array<string,mixed>>}
	 */
	private static function tree( WP_Post $post ): array {
		$raw = get_post_meta( $post->ID, Document::META_DATA, true );

		return ( new Tree() )->normalize( is_string( $raw ) ? $raw : null );
	}

	/**
	 * List entry of a saved template.
	 *
	 * @return array<string,mixed>
	 */
	private static function summary( WP_Post $post ): array {
		$kind = get_post_meta( $post->ID, PostType::META_KIND, true );

		return array(
			'id'        => (int) $post->ID,
			'title'     => html_entity_decode( $post->post_title, ENT_QUOTES, 'UTF-8' ),
			'kind'      => is_string( $kind ) && in_array( $kind, PostType::KINDS, true ) ? $kind : 'section',
			'date'      => (string) get_post_time( 'c', true, $post ),
			'source'    => 'saved',
			'canDelete' => current_user_can( 'delete_post', $post->ID ),
			'preview'   => self::preview( self::tree( $post ) ),
		);
	}
}
