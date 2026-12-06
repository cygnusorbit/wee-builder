<?php
/**
 * Frontend (P4b): the tabs, accordion and nav-menu scripts load only on
 * pages that render those elements.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Assets;
use WeeBuilder\Document;
use WeeBuilder\Frontend;

class FrontendP4bTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_styles']  = null;
		$GLOBALS['wp_scripts'] = null;
		Frontend::reset();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function tear_down(): void {
		$GLOBALS['wp_styles']  = null;
		$GLOBALS['wp_scripts'] = null;
		Frontend::reset();
		parent::tear_down();
	}

	private function page_with( array $elements ): int {
		$id = self::factory()->post->create(
			array(
				'post_type'    => 'page',
				'post_excerpt' => '',
			)
		);
		Document::save(
			$id,
			array(
				'root' => array(
					array(
						'type'     => 'container',
						'children' => array(
							array(
								'type'     => 'column',
								'children' => $elements,
							),
						),
					),
				),
			)
		);

		return $id;
	}

	private function visit( int $id ): string {
		$this->go_to( get_permalink( $id ) );
		do_action( 'wp_enqueue_scripts' );
		$GLOBALS['wp_query']->the_post();

		return (string) apply_filters( 'the_content', get_the_content() );
	}

	public function test_tabs_and_accordion_pages_load_their_scripts_only(): void {
		$this->visit( $this->page_with( array( array( 'type' => 'tabs' ), array( 'type' => 'accordion' ) ) ) );

		$this->assertTrue( wp_script_is( Assets::TABS, 'enqueued' ) );
		$this->assertTrue( wp_script_is( Assets::ACCORDION, 'enqueued' ) );
		$this->assertFalse( wp_script_is( Assets::NAV_MENU, 'enqueued' ) );
		$this->assertFalse( wp_script_is( Assets::COUNTER, 'enqueued' ) );
		$this->assertSame( 'defer', wp_scripts()->get_data( Assets::TABS, 'strategy' ) );
	}

	public function test_nav_menu_without_a_menu_loads_nothing_extra(): void {
		$this->visit( $this->page_with( array( array( 'type' => 'nav-menu' ), array( 'type' => 'posts-grid' ) ) ) );

		$this->assertTrue( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_script_is( Assets::NAV_MENU, 'enqueued' ), 'an element that renders nothing adds no script' );
	}

	public function test_nav_menu_page_loads_the_menu_script(): void {
		$menu = wp_create_nav_menu( 'Main' );
		wp_update_nav_menu_item( $menu, 0, array( 'menu-item-title' => 'Home', 'menu-item-url' => home_url( '/' ), 'menu-item-status' => 'publish' ) );

		$html = $this->visit( $this->page_with( array( array( 'type' => 'nav-menu', 'content' => array( 'menu' => (string) $menu ) ) ) ) );

		$this->assertStringContainsString( 'data-wee-nav-menu', $html );
		$this->assertTrue( wp_script_is( Assets::NAV_MENU, 'enqueued' ) );
		$this->assertFalse( wp_script_is( Assets::TABS, 'enqueued' ) );
	}

	public function test_posts_grid_inside_a_page_lists_pages_without_recursion(): void {
		$inner = $this->page_with( array( array( 'type' => 'heading', 'content' => array( 'text' => 'Inner page' ) ) ) );
		$grid  = $this->page_with( array( array( 'type' => 'posts-grid', 'content' => array( 'postType' => 'page' ) ) ) );

		$html = $this->visit( $grid );

		$this->assertStringContainsString( 'wee-posts-grid', $html );
		$this->assertStringContainsString( 'Inner page', $html, 'excerpt from the stored HTML' );
		$this->assertGreaterThan( 0, $inner );
	}
}
