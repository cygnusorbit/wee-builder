<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\Registry;

final class AbilitiesRegistryTest extends WP_UnitTestCase {

	public function test_definitions_are_namespaced_and_have_callbacks(): void {
		$defs = Registry::definitions();
		$this->assertArrayHasKey( 'wee-builder/get-info', $defs );
		foreach ( $defs as $name => $args ) {
			$this->assertStringStartsWith( 'wee-builder/', $name );
			$this->assertIsCallable( $args['execute_callback'] );
			$this->assertIsCallable( $args['permission_callback'] );
		}
	}

	public function test_filter_can_add_a_definition(): void {
		add_filter(
			'wee_builder_abilities',
			static function ( $defs ) {
				$defs['wee-builder/x'] = array( 'label' => 'x' );
				return $defs;
			}
		);
		$this->assertArrayHasKey( 'wee-builder/x', Registry::definitions() );
	}

	public function test_permission_follows_capability(): void {
		wp_set_current_user( 0 );
		$this->assertFalse( Registry::can_use() );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
		$this->assertTrue( Registry::can_use() );
	}

	public function test_get_info_shape(): void {
		$info = Registry::get_info();
		$this->assertSame( array( 'version', 'pro', 'elements', 'pages', 'templates' ), array_keys( $info ) );
		$this->assertContains( 'heading', $info['elements'] );
	}
}
