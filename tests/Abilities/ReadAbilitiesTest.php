<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\ReadAbilities;
use WeeBuilder\Abilities\Registry;

final class AbilitiesReadAbilitiesTest extends WP_UnitTestCase {

	public function test_definitions_include_all_read_abilities(): void {
		ReadAbilities::hooks();
		$defs = Registry::definitions();
		foreach ( array( 'list-pages', 'get-page', 'list-elements', 'get-tokens', 'list-templates', 'get-template' ) as $name ) {
			$this->assertArrayHasKey( 'wee-builder/' . $name, $defs );
			$this->assertTrue( $defs[ 'wee-builder/' . $name ]['meta']['annotations']['readonly'] );
		}
	}

	public function test_list_elements_one_type_has_fields(): void {
		$out = ReadAbilities::list_elements( array( 'type' => 'heading' ) );
		$this->assertSame( 'heading', $out['elements'][0]['type'] );
		$this->assertNotEmpty( $out['elements'][0]['fields'] );
	}

	public function test_unknown_element_is_an_error(): void {
		$this->assertWPError( ReadAbilities::list_elements( array( 'type' => 'nope' ) ) );
	}

	public function test_get_page_needs_edit_access(): void {
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'publish' ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertWPError( ReadAbilities::get_page( array( 'id' => $id ) ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$out = ReadAbilities::get_page( array( 'id' => $id ) );
		$this->assertArrayHasKey( 'tree', $out );
	}

	public function test_query_finds_by_field_key(): void { // wee-patch-426
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$out   = ReadAbilities::list_elements( array( 'query' => 'floating' ) );
		$types = array_column( $out['elements'], 'type' );
		$this->assertContains( 'floating-objects', $types );
	}

	public function test_detail_adds_fields_and_style_groups(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$out = ReadAbilities::list_elements( array( 'query' => 'button', 'detail' => true ) );
		$this->assertNotEmpty( $out['elements'] );
		foreach ( $out['elements'] as $e ) {
			$this->assertNotEmpty( $e['fields'] );
			$this->assertIsArray( $e['style_groups'] );
			$this->assertContains( $e['tier'], array( 'core', 'pro' ) );
		}
	}

	public function test_no_options_keeps_old_output_shape(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$out = ReadAbilities::list_elements();
		$this->assertSame( array( 'type', 'label', 'category', 'allowed_children' ), array_keys( $out['elements'][0] ) );
	}
}
