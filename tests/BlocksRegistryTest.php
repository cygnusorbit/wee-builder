<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Blocks\Registry;

class BlocksRegistryTest extends WP_UnitTestCase {

	private const FIXTURE = __DIR__ . '/fixtures/blocks/sample';

	public function set_up(): void {
		parent::set_up();
		Registry::hooks();
	}

	public function tear_down(): void {
		remove_theme_support( 'wee-builder' );
		$registry = WP_Block_Type_Registry::get_instance();
		foreach ( array( 'wee/sample', 'wee/own' ) as $name ) {
			if ( $registry->is_registered( $name ) ) {
				unregister_block_type( $name );
			}
		}
		parent::tear_down();
	}

	private function category_slugs(): array {
		$context = new WP_Block_Editor_Context();
		return wp_list_pluck( get_block_categories( $context ), 'slug' );
	}

	public function test_registers_sample_with_shared_attributes(): void {
		Registry::register_directory( self::FIXTURE );

		$type = WP_Block_Type_Registry::get_instance()->get_registered( 'wee/sample' );

		$this->assertNotNull( $type );
		$this->assertArrayHasKey( 'weeStyle', $type->attributes );
		$this->assertArrayHasKey( 'weeAdvanced', $type->attributes );
		$this->assertSame( 'object', $type->attributes['weeStyle']['type'] );
	}

	public function test_registering_twice_is_harmless(): void {
		Registry::register_directory( self::FIXTURE );
		Registry::register_directory( self::FIXTURE );

		$this->assertTrue( WP_Block_Type_Registry::get_instance()->is_registered( 'wee/sample' ) );
	}

	public function test_category_present_exactly_once(): void {
		$slugs = $this->category_slugs();

		$this->assertContains( 'wee-builder', $slugs );
		$this->assertSame( 1, count( array_keys( $slugs, 'wee-builder', true ) ) );

		$once  = Registry::filter_categories( array() );
		$twice = Registry::filter_categories( $once );
		$this->assertCount( 1, $twice );
		$this->assertSame( 'Wee-Builder', $twice[0]['title'] );
	}

	public function test_blocks_stay_registered_without_theme_support(): void {
		Registry::register_directory( self::FIXTURE );
		remove_theme_support( 'wee-builder' );

		$this->assertTrue( WP_Block_Type_Registry::get_instance()->is_registered( 'wee/sample' ) );
	}

	public function test_own_wee_style_default_is_kept(): void {
		$own      = array(
			'type'    => 'object',
			'default' => array( 'desktop' => array( 'color' => 'red' ) ),
		);
		$metadata = apply_filters(
			'block_type_metadata',
			array(
				'name'       => 'wee/own',
				'attributes' => array( 'weeStyle' => $own ),
			)
		);

		$this->assertSame( $own, $metadata['attributes']['weeStyle'] );
		$this->assertArrayHasKey( 'weeAdvanced', $metadata['attributes'] );
	}

	public function test_metadata_without_attributes_key_gets_shared_attributes(): void {
		$metadata = Registry::filter_metadata( array( 'name' => 'wee/x' ) );

		$this->assertSame( array( 'weeStyle', 'weeAdvanced' ), array_keys( $metadata['attributes'] ) );
	}

	public function test_non_wee_blocks_untouched(): void {
		$core = array( 'name' => 'core/paragraph' );
		$odd  = array( 'name' => 'weekly/thing' );

		$this->assertSame( $core, Registry::filter_metadata( $core ) );
		$this->assertSame( $odd, Registry::filter_metadata( $odd ) );
		$this->assertSame( array(), Registry::filter_metadata( array() ) );
		$this->assertSame( 'x', Registry::filter_metadata( 'x' ) );
	}

	public function test_missing_or_unreadable_paths_do_not_error(): void {
		Registry::register_directory( __DIR__ . '/fixtures/blocks/does-not-exist' );
		Registry::register_all();

		$this->assertFalse( WP_Block_Type_Registry::get_instance()->is_registered( 'wee/does-not-exist' ) );
	}

	public function test_hooks_are_registered_once(): void {
		Registry::hooks();
		Registry::hooks();

		$this->assertSame( 10, has_action( 'init', array( Registry::class, 'register_all' ) ) );
		$this->assertSame( 10, has_filter( 'block_type_metadata', array( Registry::class, 'filter_metadata' ) ) );
	}
}
