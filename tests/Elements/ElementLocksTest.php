<?php
/**
 * Every registered element passes the locks: nothing it declares is outside the panel. wee-patch-443
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\ElementLocks;

final class ElementLocksTest extends WP_UnitTestCase {

	public function test_every_element_passes_the_locks(): void {
		$result = ElementLocks::audit();
		$this->assertGreaterThan( 20, $result['checked'] );
		$this->assertSame( array(), $result['problems'], wp_json_encode( array_slice( $result['problems'], 0, 10 ) ) );
	}

	public function test_ledger_lists_fields_and_groups(): void {
		$result = ElementLocks::audit( 'heading', true );
		$this->assertSame( 1, $result['checked'] );
		$this->assertSame( 'heading', $result['ledger'][0]['type'] );
		$this->assertNotEmpty( $result['ledger'][0]['fields'] );
		$this->assertContains( 'typography', $result['ledger'][0]['style_groups'] );
	}

	public function test_unknown_type_is_reported(): void {
		$result = ElementLocks::audit( 'nope-nope' );
		$this->assertFalse( $result['ok'] );
		$this->assertSame( 'unknown-type', $result['problems'][0]['kind'] );
	}
}
