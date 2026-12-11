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
