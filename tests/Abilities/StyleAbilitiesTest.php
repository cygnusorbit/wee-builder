<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\StyleAbilities;

final class AbilitiesStyleAbilitiesTest extends WP_UnitTestCase {

	public function test_merge_upserts_by_slug_and_removes(): void {
		$current = array( 'colors' => array( array( 'slug' => 'a', 'value' => '#111111' ), array( 'slug' => 'b', 'value' => '#222222' ) ), 'fonts' => array(), 'sizes' => array() );
		$out     = StyleAbilities::merge( $current, array( 'colors' => array( array( 'slug' => 'A', 'value' => '#999999' ), array( 'slug' => 'c', 'value' => '#333333' ) ), 'remove' => array( 'colors' => array( 'b' ) ) ) );
		$this->assertSame( array( 'a', 'c' ), array_column( $out['colors'], 'slug' ) );
		$this->assertSame( '#999999', $out['colors'][0]['value'] );
	}

	public function test_replace_swaps_the_list(): void {
		$current = array( 'colors' => array( array( 'slug' => 'a', 'value' => '#111111' ) ), 'fonts' => array(), 'sizes' => array() );
		$out     = StyleAbilities::merge( $current, array( 'replace' => true, 'colors' => array( array( 'slug' => 'z', 'value' => '#000000' ) ) ) );
		$this->assertSame( array( 'z' ), array_column( $out['colors'], 'slug' ) );
	}

	public function test_invalid_value_is_dropped_with_warning(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$out = StyleAbilities::update_tokens( array( 'dry_run' => true, 'colors' => array( array( 'slug' => 'bad', 'value' => 'url(javascript:x)' ) ) ) );
		$this->assertNotEmpty( $out['warnings'] );
	}

	public function test_editor_cannot_manage(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
		$this->assertFalse( StyleAbilities::can_manage() );
	}
}
