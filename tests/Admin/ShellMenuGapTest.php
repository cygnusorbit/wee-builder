<?php
/**
 * No blank gap under the WeellooW admin menu item.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\Shell;

class ShellMenuGapTest extends WP_UnitTestCase {

	private function items(): array {
		return array(
			2 => array( 'Dashboard', 'read', 'index.php', '', 'menu-top' ),
			3 => array( 'WeellooW', 'edit_posts', Shell::SLUG, '', 'menu-top' ),
			4 => array( '', 'read', 'separator1', '', 'wp-menu-separator' ),
			5 => array( 'Posts', 'edit_posts', 'edit.php', '', 'menu-top' ),
			59 => array( '', 'read', 'separator2', '', 'wp-menu-separator' ),
		);
	}

	public function test_divider_right_after_weelloow_is_removed(): void {
		$out = Shell::without_gap_after( $this->items(), Shell::SLUG );

		$this->assertSame( array( 2, 3, 5, 59 ), array_keys( $out ) );
	}

	public function test_other_dividers_stay(): void {
		$out = Shell::without_gap_after( $this->items(), Shell::SLUG );

		$this->assertArrayHasKey( 59, $out );
	}

	public function test_nothing_changes_when_no_divider_follows(): void {
		$items = $this->items();
		unset( $items[4] );

		$this->assertSame( $items, Shell::without_gap_after( $items, Shell::SLUG ) );
	}

	public function test_nothing_changes_without_our_item(): void {
		$items = $this->items();
		unset( $items[3] );

		$this->assertSame( $items, Shell::without_gap_after( $items, Shell::SLUG ) );
	}
}
