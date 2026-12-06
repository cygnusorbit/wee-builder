<?php
/**
 * Block registry: registers built Wee-Builder blocks and gives every
 * `wee/*` block the shared style and advanced attributes.
 *
 * Blocks are compiled by @wordpress/scripts into build/elements/<name>/block.json.
 * Registration never depends on the active theme, so switching to a theme
 * without `wee-builder` support leaves every block registered.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Blocks;

defined( 'ABSPATH' ) || exit;

final class Registry {

	/**
	 * Block category slug.
	 */
	public const CATEGORY = 'wee-builder';

	/**
	 * Block name prefix that receives the shared attributes.
	 */
	private const NAMESPACE_PREFIX = 'wee/';

	/**
	 * Hook the registry into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( false === has_action( 'init', array( self::class, 'register_all' ) ) ) {
			add_action( 'init', array( self::class, 'register_all' ) );
		}
		if ( false === has_filter( 'block_type_metadata', array( self::class, 'filter_metadata' ) ) ) {
			add_filter( 'block_type_metadata', array( self::class, 'filter_metadata' ) );
		}
		if ( false === has_filter( 'block_categories_all', array( self::class, 'filter_categories' ) ) ) {
			add_filter( 'block_categories_all', array( self::class, 'filter_categories' ) );
		}

		// Booted after init already ran: register now instead of never.
		if ( did_action( 'init' ) && ! doing_action( 'init' ) ) {
			self::register_all();
		}
	}

	/**
	 * Register every built block found in build/elements/<name>/block.json.
	 */
	public static function register_all(): void {
		$files = glob( WEE_BUILDER_PATH . 'build/elements/*/block.json' );

		if ( ! is_array( $files ) ) {
			return;
		}

		foreach ( $files as $file ) {
			self::register_directory( dirname( $file ) );
		}
	}

	/**
	 * Register the block whose block.json lives in $dir.
	 *
	 * Missing, unreadable, malformed or already registered blocks are skipped.
	 *
	 * @param string $dir Directory containing block.json.
	 */
	public static function register_directory( string $dir ): void {
		$file = rtrim( $dir, '/\\' ) . '/block.json';

		if ( ! is_readable( $file ) ) {
			return;
		}

		$raw  = file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		$json = false === $raw ? null : json_decode( $raw, true );

		if ( ! is_array( $json ) || ! isset( $json['name'] ) || ! is_string( $json['name'] ) ) {
			return;
		}

		if ( \WP_Block_Type_Registry::get_instance()->is_registered( $json['name'] ) ) {
			return;
		}

		register_block_type_from_metadata( $dir );
	}

	/**
	 * Add the shared attributes to every `wee/*` block.
	 *
	 * Attributes a block declares itself win over the shared defaults.
	 *
	 * @param mixed $metadata Parsed block.json data.
	 * @return mixed
	 */
	public static function filter_metadata( $metadata ) {
		if ( ! is_array( $metadata ) || ! isset( $metadata['name'] ) || ! is_string( $metadata['name'] ) ) {
			return $metadata;
		}

		if ( 0 !== strpos( $metadata['name'], self::NAMESPACE_PREFIX ) ) {
			return $metadata;
		}

		$own = ( isset( $metadata['attributes'] ) && is_array( $metadata['attributes'] ) )
			? $metadata['attributes']
			: array();

		$metadata['attributes'] = $own + self::shared_attributes();

		return $metadata;
	}

	/**
	 * Append the Wee-Builder category once.
	 *
	 * @param mixed $categories Block categories.
	 * @return mixed
	 */
	public static function filter_categories( $categories ) {
		if ( ! is_array( $categories ) ) {
			return $categories;
		}

		foreach ( $categories as $category ) {
			if ( is_array( $category ) && isset( $category['slug'] ) && self::CATEGORY === $category['slug'] ) {
				return $categories;
			}
		}

		$categories[] = array(
			'slug'  => self::CATEGORY,
			'title' => __( 'Wee-Builder', 'wee-builder' ),
		);

		return $categories;
	}

	/**
	 * Attributes every `wee/*` block receives.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	private static function shared_attributes(): array {
		return array(
			'weeStyle'    => array(
				'type'    => 'object',
				'default' => array(),
			),
			'weeAdvanced' => array(
				'type'    => 'object',
				'default' => array(),
			),
		);
	}
}
