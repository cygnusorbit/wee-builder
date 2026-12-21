<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\Guard;

final class AbilitiesGuardTest extends WP_UnitTestCase {

	public function test_switch_defaults_on_and_turns_off(): void {
		$this->assertTrue( Guard::enabled() );
		update_option( Guard::OPTION, '0' );
		$this->assertFalse( Guard::enabled() );
	}

	public function test_summary_hides_trees_and_secrets(): void {
		$s = Guard::summary( array( 'id' => 5, 'tree' => array( 'root' => array() ), 'api_key' => 'abc', 'confirm_live' => true ) );
		$this->assertStringContainsString( 'id=5', $s );
		$this->assertStringContainsString( 'tree=…', $s );
		$this->assertStringNotContainsString( 'abc', $s );
		$this->assertStringContainsString( 'confirm_live=true', $s );
	}

	public function test_only_our_abilities_count(): void {
		$this->assertTrue( Guard::ours( 'wee-builder/save-page' ) );
		$this->assertTrue( Guard::ours( 'weelloow/update-options' ) );
		$this->assertFalse( Guard::ours( 'woocommerce/product-delete' ) );
	}
}
