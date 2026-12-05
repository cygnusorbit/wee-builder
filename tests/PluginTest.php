<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Plugin;

class PluginTest extends WP_UnitTestCase {

	public function test_maybe_boot_fails_on_old_php(): void {
		$before = did_action( 'wee_builder_loaded' );
		$this->assertFalse( Plugin::maybe_boot( '8.0.0', '7.0' ) );
		$this->assertSame( $before, did_action( 'wee_builder_loaded' ) );
	}

	public function test_boot_is_idempotent(): void {
		Plugin::boot();
		Plugin::boot();
		$this->assertSame( 1, did_action( 'wee_builder_loaded' ) );
	}

	public function test_maybe_boot_succeeds_on_supported_versions(): void {
		$this->assertTrue( Plugin::maybe_boot( '8.3.0', '7.0' ) );
	}
}
