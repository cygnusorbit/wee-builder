<?php
/**
 * Model\Interactions: sanitizing (parity with the editor through
 * tests/fixtures/model/interactions-cases.json) and the Sanitizer hook.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\Interactions;
use WeeBuilder\Model\Sanitizer;

class InteractionsTest extends WP_UnitTestCase {

	public function test_parity_fixture(): void {
		$fixture = json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/model/interactions-cases.json' ), true );

		$this->assertGreaterThanOrEqual( 8, count( $fixture['cases'] ) );

		foreach ( $fixture['cases'] as $case ) {
			$this->assertSame( $case['expected'], Interactions::sanitize( $case['input'] ), $case['name'] );
		}
	}

	public function test_advanced_keeps_a_clean_list(): void {
		$advanced = ( new Sanitizer() )->advanced( array( 'interactions' => array( array( 'trigger' => 'hover', 'effect' => 'scale' ) ) ) );

		$this->assertSame( 'hover', $advanced['interactions'][0]['trigger'] );
		$this->assertArrayNotHasKey( 'interactions', ( new Sanitizer() )->advanced( array( 'interactions' => 'x' ) ) );
	}
}

// wee-patch-314: switched-off interactions and older motion kinds.
class InteractionsOffTest extends WP_UnitTestCase {

	public function test_active_drops_switched_off_items(): void {
		$items = Interactions::sanitize( array( array( 'trigger' => 'hover', 'off' => true ), array( 'trigger' => 'view' ) ) );

		$this->assertTrue( $items[0]['off'] );
		$this->assertCount( 1, Interactions::active( $items ) );
		$this->assertSame( 'view', Interactions::active( $items )[0]['trigger'] );
	}

	public function test_fx_off_is_clean_and_removes_the_fx_keys(): void {
		$this->assertSame( array( 'animIn', 'hoverFx' ), Interactions::sanitize_fx_off( array( 'hoverFx', 'nope', 'animIn' ) ) );
		$this->assertSame( array(), Interactions::sanitize_fx_off( 'x' ) );

		$fx = Interactions::fx_without( array( 'animIn' => 'fade-up', 'animDelay' => 200, 'hoverFx' => 'lift', 'other' => 1 ), array( 'animIn' ) );

		$this->assertSame( array( 'hoverFx' => 'lift', 'other' => 1 ), $fx );
	}

	public function test_advanced_keeps_fx_off(): void {
		$advanced = ( new Sanitizer() )->advanced( array( 'fxOff' => array( 'parallax', 'bad' ) ) );

		$this->assertSame( array( 'parallax' ), $advanced['fxOff'] );
	}
}
