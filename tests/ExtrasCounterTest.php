<?php
/**
 * Extras > Counter settings and the [weelloow_counter] shortcode. Patch 795.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Extras\CounterShortcode;
use WeeBuilder\Extras\Settings;

final class ExtrasCounterTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		delete_option( Settings::OPTION );
	}

	public function test_defaults_are_neutral(): void {
		$s = Settings::get();
		$this->assertSame( '', $s['counter_before'] );
		$this->assertSame( '', $s['counter_after'] );
		$this->assertSame( '1000', $s['counter_start'] );
		$this->assertSame( '0', $s['counter_rate'] );
		$this->assertTrue( $s['counter_sep'] );
	}

	public function test_sanitize_clamps_and_cleans(): void {
		$s = Settings::sanitize(
			array(
				'counter_before'       => '<b>Over</b>',
				'counter_start'        => '35,018,537,135 popups',
				'counter_ms'           => '99999',
				'counter_rate'         => '-5',
				'counter_color'        => 'red',
				'counter_number_color' => '#FFF',
				'counter_number_bg'    => '#8267f6',
			)
		);
		$this->assertSame( 'Over', $s['counter_before'] );
		$this->assertSame( '35018537135', $s['counter_start'] );
		$this->assertSame( '20000', $s['counter_ms'] );
		$this->assertSame( '0', $s['counter_rate'] );
		$this->assertSame( '', $s['counter_color'] );
		$this->assertSame( '#FFF', $s['counter_number_color'] );
		$this->assertSame( '#8267f6', $s['counter_number_bg'] );
	}

	public function test_shortcode_uses_the_extras_values(): void {
		update_option(
			Settings::OPTION,
			Settings::sanitize(
				array(
					'counter_before' => 'Over',
					'counter_after'  => 'popups served',
					'counter_start'  => '35018537135',
					'counter_ms'     => '0',
					'counter_rate'   => '187',
					'counter_sep'    => '1',
					'counter_number_bg' => '#8267f6',
				)
			)
		);
		$html = CounterShortcode::render( array() );
		$this->assertStringContainsString( '<span class="wee-ex-counter__before">Over</span>', $html );
		$this->assertStringContainsString( '<span class="wee-ex-counter__after">popups served</span>', $html );
		$this->assertStringContainsString( 'data-wee-counter-start="35018537135" data-wee-counter-end="35018537135" data-wee-counter-duration="0" data-wee-counter-rate="187" data-wee-counter-sep="1"', $html );
		$this->assertStringContainsString( '>35,018,537,135</span>', $html );
		$this->assertStringContainsString( 'background:#8267f6', $html );
		$this->assertTrue( wp_script_is( \WeeBuilder\Assets::COUNTER, 'enqueued' ) );
	}

	public function test_attributes_override_and_are_escaped(): void {
		$html = CounterShortcode::render( array( 'before' => '<i>A</i>', 'after' => '', 'start' => '5000', 'duration' => '1500', 'rate' => '2', 'separator' => '0', 'color' => '#111111', 'number_bg' => 'javascript:x' ) );
		$this->assertStringContainsString( '&lt;i&gt;A&lt;/i&gt;', $html );
		$this->assertStringNotContainsString( 'wee-ex-counter__after', $html );
		$this->assertStringContainsString( 'data-wee-counter-start="0" data-wee-counter-end="5000" data-wee-counter-duration="1500" data-wee-counter-rate="2"', $html );
		$this->assertStringNotContainsString( 'data-wee-counter-sep', $html );
		$this->assertStringContainsString( '>5000</span>', $html );
		$this->assertStringContainsString( 'color:#111111', $html );
		$this->assertStringNotContainsString( 'javascript', $html );
	}

	public function test_shortcode_is_registered(): void {
		CounterShortcode::hooks();
		$this->assertTrue( shortcode_exists( 'weelloow_counter' ) );
		$this->assertStringContainsString( 'wee-ex-counter', do_shortcode( '[weelloow_counter start="7"]' ) );
	}
}
