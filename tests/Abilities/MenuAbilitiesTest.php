<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\MenuAbilities;

final class AbilitiesMenuAbilitiesTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function test_clean_drops_bad_links_and_deep_items(): void {
		$w     = array();
		$n     = 0;
		$items = MenuAbilities::clean( array(
			array( 'title' => 'Ok', 'url' => 'https://example.com' ),
			array( 'title' => 'Bad', 'url' => 'javascript:alert(1)' ),
			array( 'title' => '', 'url' => '/x' ),
		), 1, $n, $w );
		$this->assertCount( 1, $items );
		$this->assertSame( 1, $n );
		$this->assertNotEmpty( $w );
	}

	public function test_create_replace_restore(): void {
		$made = MenuAbilities::save_menu( array( 'name' => 'T', 'items' => array( array( 'title' => 'A', 'url' => '/a', 'children' => array( array( 'title' => 'A1', 'url' => '/a1' ) ) ) ) ) );
		$id   = $made['id'];
		$this->assertSame( 'A1', $made['items'][0]['children'][0]['title'] );
		MenuAbilities::save_menu( array( 'id' => $id, 'items' => array( array( 'title' => 'B', 'url' => '/b' ) ) ) );
		$this->assertSame( 'B', MenuAbilities::get_menu( array( 'id' => $id ) )['items'][0]['title'] );
		MenuAbilities::restore_menu( array( 'id' => $id ) );
		$this->assertSame( 'A', MenuAbilities::get_menu( array( 'id' => $id ) )['items'][0]['title'] );
	}

	public function test_live_menu_needs_confirmation(): void {
		register_nav_menu( 'primary', 'Primary' );
		$made = MenuAbilities::save_menu( array( 'name' => 'L', 'items' => array( array( 'title' => 'A', 'url' => '/a' ) ) ) );
		$this->assertWPError( MenuAbilities::assign_location( array( 'location' => 'primary', 'id' => $made['id'] ) ) );
		MenuAbilities::assign_location( array( 'location' => 'primary', 'id' => $made['id'], 'confirm_live' => true ) );
		$this->assertWPError( MenuAbilities::save_menu( array( 'id' => $made['id'], 'items' => array( array( 'title' => 'B', 'url' => '/b' ) ) ) ) );
	}
}
