<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\ExtrasAbilities;
use WeeBuilder\Extras\Settings;

final class AbilitiesExtrasAbilitiesTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		delete_option( Settings::OPTION );
		delete_option( ExtrasAbilities::PREV );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function test_update_merges_and_keeps_other_keys(): void {
		$r = ExtrasAbilities::update_extras( array( 'extras' => array( 'rail' => true, 'side' => 'left' ), 'confirm_live' => true ) );
		$this->assertTrue( $r['extras']['rail'] );
		$this->assertSame( 'left', $r['extras']['side'] );
		$this->assertSame( Settings::defaults()['ruler'], $r['extras']['ruler'] );
	}

	public function test_unknown_key_warns_and_is_not_saved(): void {
		$r = ExtrasAbilities::update_extras( array( 'extras' => array( 'bogus' => 1, 'rail' => true ), 'confirm_live' => true ) );
		$this->assertNotEmpty( $r['warnings'] );
		$this->assertArrayNotHasKey( 'bogus', get_option( Settings::OPTION ) );
	}

	public function test_bad_hex_is_dropped_with_warning(): void {
		$r = ExtrasAbilities::update_extras( array( 'extras' => array( 'line_color' => 'red' ), 'confirm_live' => true ) );
		$this->assertSame( '', $r['extras']['line_color'] );
		$this->assertCount( 1, $r['warnings'] );
	}

	public function test_out_of_range_width_is_clamped_with_warning(): void {
		$r = ExtrasAbilities::update_extras( array( 'extras' => array( 'width' => 500 ), 'confirm_live' => true ) );
		$this->assertSame( 120, $r['extras']['width'] );
		$this->assertNotEmpty( $r['warnings'] );
	}

	public function test_px_string_width_is_coerced(): void {
		$r = ExtrasAbilities::update_extras( array( 'extras' => array( 'width' => '60px' ), 'confirm_live' => true ) );
		$this->assertSame( 60, $r['extras']['width'] );
		$this->assertNotEmpty( $r['warnings'] );
	}

	public function test_dry_run_changes_nothing(): void {
		$before = get_option( Settings::OPTION, 'none' );
		$r      = ExtrasAbilities::update_extras( array( 'extras' => array( 'rail' => true ), 'dry_run' => true ) );
		$this->assertTrue( $r['dry_run'] );
		$this->assertSame( $before, get_option( Settings::OPTION, 'none' ) );
	}

	public function test_live_save_needs_confirm(): void {
		$r = ExtrasAbilities::update_extras( array( 'extras' => array( 'rail' => true ) ) );
		$this->assertWPError( $r );
		$this->assertSame( 'wee_builder_confirm_live', $r->get_error_code() );
		$this->assertSame( 'none', get_option( Settings::OPTION, 'none' ) );
	}

	public function test_restore_round_trip(): void {
		$first = Settings::get();
		ExtrasAbilities::update_extras( array( 'extras' => array( 'rail' => true ), 'confirm_live' => true ) );
		$r = ExtrasAbilities::restore_extras( array( 'confirm_live' => true ) );
		$this->assertSame( $first, $r['extras'] );
	}

	public function test_restore_without_previous_errors(): void {
		$r = ExtrasAbilities::restore_extras( array( 'confirm_live' => true ) );
		$this->assertWPError( $r );
		$this->assertSame( 'wee_builder_no_previous', $r->get_error_code() );
	}

	public function test_editor_cannot_manage(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
		$this->assertFalse( ExtrasAbilities::can_manage() );
	}
}
