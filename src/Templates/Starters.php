<?php
/**
 * Bundled starter sections: read-only templates shipped as JSON files in
 * assets/starters/<slug>.json (never stored in the database).
 *
 * File format (see docs/developer-api.md):
 *
 *     { "version": 1, "kind": "section", "title": "Hero",
 *       "root": [ { "type": "container", "content": {...}, "style": {...},
 *                   "children": [ { "type": "column", "children": [ ... ] } ] } ] }
 *
 * Nodes need no ids (Model\Tree assigns them). The text `{{assets}}` in the
 * file is replaced by the plugin's assets URL (for bundled demo images).
 * Titles shown in the editor come from labels() (translatable); the file's
 * `title` is the fallback. Every tree goes through Model\Tree, and a
 * PHPUnit test checks that no node or content key is dropped.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Templates;

use WeeBuilder\Model\Tree;

defined( 'ABSPATH' ) || exit;

final class Starters {

	/**
	 * Folder of the starter files, relative to the plugin root.
	 */
	public const DIR = 'assets/starters/';

	/**
	 * Placeholder for the assets URL inside a starter file.
	 */
	public const ASSETS_TOKEN = '{{assets}}';

	/**
	 * Starter slug => translated title, in display order.
	 *
	 * @return array<string,string>
	 */
	public static function labels(): array {
		return array(
			'hero'           => __( 'Hero', 'wee-builder' ),
			'features'       => __( 'Three features', 'wee-builder' ),
			'call-to-action' => __( 'Call to action band', 'wee-builder' ),
			'cards'          => __( 'Three image cards', 'wee-builder' ),
			'footer'         => __( 'Simple footer', 'wee-builder' ),
			'landing'        => __( 'Landing page', 'wee-builder' ),
		);
	}

	/**
	 * Starter slug => category shown in the library's Category filter.
	 *
	 * @return array<string,string>
	 */
	public static function categories(): array {
		return array(
			'hero'           => __( 'hero', 'wee-builder' ),
			'features'       => __( 'features', 'wee-builder' ),
			'call-to-action' => __( 'call to action', 'wee-builder' ),
			'cards'          => __( 'cards', 'wee-builder' ),
			'footer'         => __( 'footer', 'wee-builder' ),
			'landing'        => __( 'landing page', 'wee-builder' ),
		);
	}

	/**
	 * The raw (decoded, token replaced) contents of a starter file, or null.
	 *
	 * @return array<string,mixed>|null
	 */
	public static function raw( string $slug ): ?array {
		if ( ! array_key_exists( $slug, self::labels() ) ) {
			return null;
		}

		$file = WEE_BUILDER_PATH . self::DIR . $slug . '.json';
		$text = is_readable( $file ) ? (string) file_get_contents( $file ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		$url  = (string) wp_json_encode( untrailingslashit( plugins_url( 'assets', WEE_BUILDER_FILE ) ) );
		$data = json_decode( str_replace( self::ASSETS_TOKEN, substr( $url, 1, -1 ), $text ), true );

		return is_array( $data ) ? $data : null;
	}

	/**
	 * Every starter: `{ id, slug, title, kind, category, source, canDelete, preview, tree }`.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function all(): array {
		$out = array();

		foreach ( self::labels() as $slug => $label ) {
			$raw = self::raw( $slug );

			if ( null === $raw ) {
				continue;
			}

			$tree = ( new Tree() )->normalize( $raw );

			if ( array() === $tree['root'] ) {
				continue;
			}

			$out[] = array(
				'id'        => 'starter-' . $slug,
				'slug'      => $slug,
				'title'     => $label,
				'kind'      => isset( $raw['kind'] ) && in_array( $raw['kind'], PostType::KINDS, true ) ? $raw['kind'] : 'section',
				'category'  => self::categories()[ $slug ] ?? '',
				'source'    => 'starter',
				'canDelete' => false,
				'preview'   => Library::preview( $tree ),
				'tree'      => $tree,
			);
		}

		// Add-ons (Pro design kits) contribute more ready-made sections.
		$filtered = apply_filters( 'wee_builder_starter_templates', $out );

		return is_array( $filtered ) ? $filtered : $out;
	}
}
