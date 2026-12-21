<?php
/**
 * The intro loader settings live on the Extras page.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Extras\Settings;

final class ExtrasIntroLoaderTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		delete_option( Settings::OPTION );
	}

	public function test_loader_is_off_by_default_and_shows_once(): void {
		$s = Settings::get();

		$this->assertFalse( $s['intro_loader'] );
		$this->assertTrue( $s['intro_once'] );
		$this->assertSame( '1200', $s['intro_ms'] );
		$this->assertSame( '', $s['intro_text'] );
		$this->assertSame( '', $s['intro_color'] );
		$this->assertSame( '', $s['intro_bg'] );
	}

	public function test_time_is_kept_between_300_and_4000(): void {
		$this->assertSame( '4000', Settings::sanitize( array( 'intro_ms' => '99999' ) )['intro_ms'] );
		$this->assertSame( '300', Settings::sanitize( array( 'intro_ms' => '10' ) )['intro_ms'] );
		$this->assertSame( '1200', Settings::sanitize( array( 'intro_ms' => '' ) )['intro_ms'] );
		$this->assertSame( '2000', Settings::sanitize( array( 'intro_ms' => '2000' ) )['intro_ms'] );
	}

	public function test_colours_must_be_hex(): void {
		$s = Settings::sanitize( array( 'intro_color' => '#ffcc00', 'intro_bg' => 'red;} body{display:none' ) );

		$this->assertSame( '#ffcc00', $s['intro_color'] );
		$this->assertSame( '', $s['intro_bg'], 'anything that is not a hex colour is dropped, so it cannot reach the page CSS' );
	}

	public function test_saved_values_round_trip(): void {
		update_option( Settings::OPTION, array( 'intro_loader' => '1', 'intro_text' => 'Hello', 'intro_once' => '0', 'intro_ms' => '2500' ) );
		$s = Settings::get();

		$this->assertTrue( $s['intro_loader'] );
		$this->assertFalse( $s['intro_once'] );
		$this->assertSame( 'Hello', $s['intro_text'] );
		$this->assertSame( '2500', $s['intro_ms'] );
	}

	public function test_old_layout_values_are_used_until_saved_here(): void {
		if ( ! class_exists( '\\WeeCore\\Options\\Store' ) ) {
			$this->markTestSkipped( 'WeeCore is not loaded.' );
		}

		update_option( \WeeCore\Options\Store::OPTION, array( 'layout' => array( 'intro_loader' => '1', 'intro_text' => 'Old title', 'intro_ms' => '1800' ) ) );
		$s = Settings::get();

		$this->assertTrue( $s['intro_loader'] );
		$this->assertSame( 'Old title', $s['intro_text'] );
		$this->assertSame( '1800', $s['intro_ms'] );

		update_option( Settings::OPTION, array( 'intro_loader' => '0', 'intro_text' => '', 'intro_ms' => '1200', 'intro_once' => '1' ) );
		$this->assertFalse( Settings::get()['intro_loader'], 'once saved on the Extras page, the old values no longer apply' );

		delete_option( \WeeCore\Options\Store::OPTION );
	}
}
