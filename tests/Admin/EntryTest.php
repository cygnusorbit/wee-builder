<?php
/**
 * Admin\Entry: "Edit with Wee-Builder" links.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorPage;
use WeeBuilder\Admin\Entry;
use WeeBuilder\Document;

class EntryTest extends WP_UnitTestCase {

	private WP_Post $page;

	public function set_up(): void {
		parent::set_up();
		require_once ABSPATH . WPINC . '/class-wp-admin-bar.php';
		$this->page = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_title' => 'About' ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
	}

	public function tear_down(): void {
		$GLOBALS['pagenow'] = 'index.php';
		unset( $GLOBALS['post'] );
		set_current_screen( 'front' );
		parent::tear_down();
	}

	public function test_hooks(): void {
		$this->assertSame( 10, has_filter( 'page_row_actions', array( Entry::class, 'row_actions' ) ) );
		$this->assertSame( 10, has_filter( 'post_row_actions', array( Entry::class, 'row_actions' ) ) );
		$this->assertSame( 81, has_action( 'admin_bar_menu', array( Entry::class, 'admin_bar' ) ) );
		$this->assertSame( 10, has_action( 'edit_form_top', array( Entry::class, 'edit_form_top' ) ) );
	}

	public function test_row_action_after_edit(): void {
		$actions = Entry::row_actions( array( 'edit' => 'E', 'trash' => 'T' ), $this->page );

		$this->assertSame( array( 'edit', 'wee_builder', 'trash' ), array_keys( $actions ) );
		$this->assertStringContainsString( esc_url( EditorPage::url( $this->page->ID ) ), $actions['wee_builder'] );
		$this->assertStringContainsString( '>Edit with Wee-Builder</a>', $actions['wee_builder'] );
	}

	public function test_no_row_action_where_the_editor_cannot_open(): void {
		$trashed = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_status' => 'trash' ) );
		$draft   = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_status' => 'auto-draft' ) );

		$this->assertSame( array( 'edit' => 'E' ), Entry::row_actions( array( 'edit' => 'E' ), $trashed ) );
		$this->assertSame( array( 'edit' => 'E' ), Entry::row_actions( array( 'edit' => 'E' ), $draft ) );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertSame( array( 'edit' => 'E' ), Entry::row_actions( array( 'edit' => 'E' ), $this->page ) );
	}

	public function test_post_state_for_builder_pages(): void {
		$this->assertSame( array(), Entry::post_states( array(), $this->page ) );
		update_post_meta( $this->page->ID, Document::META_ENABLED, '1' );
		$this->assertSame( array( 'wee_builder' => 'Wee-Builder' ), Entry::post_states( array(), $this->page ) );
	}

	public function test_admin_bar_on_the_front_end(): void {
		$this->go_to( get_permalink( $this->page ) );
		$bar = new WP_Admin_Bar();
		Entry::admin_bar( $bar );
		$this->assertSame( EditorPage::url( $this->page->ID ), $bar->get_node( Entry::NODE_ID )->href );

		$this->go_to( home_url( '/?s=x' ) );
		$bar = new WP_Admin_Bar();
		Entry::admin_bar( $bar );
		$this->assertNull( $bar->get_node( Entry::NODE_ID ), 'not on archives' );
	}

	public function test_classic_edit_screen_button_on_post_php_and_post_new_php(): void {
		set_current_screen( 'page' );
		$GLOBALS['pagenow'] = 'post.php';
		$GLOBALS['post']    = $this->page;

		ob_start();
		Entry::edit_form_top( $this->page );
		$html = ob_get_clean();
		$this->assertStringContainsString( esc_url( EditorPage::url( $this->page->ID ) ), $html );

		$bar = new WP_Admin_Bar();
		Entry::admin_bar( $bar );
		$this->assertNotNull( $bar->get_node( Entry::NODE_ID ), 'admin bar on the edit screen' );

		// Add Page / Add Post (patches 915, 1348): the button shows for the auto-draft too, grey and without a link.
		$draft = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_status' => 'auto-draft' ) );
		$GLOBALS['pagenow'] = 'post-new.php';
		$GLOBALS['post']    = $draft;
		ob_start();
		Entry::edit_form_top( $draft );
		$add = ob_get_clean();
		$this->assertStringContainsString( 'aria-disabled="true"', $add, 'post-new.php shows a disabled button' );
		$this->assertStringNotContainsString( 'href=', $add, 'no link until the item is saved' );

		$GLOBALS['pagenow'] = 'index.php';
		ob_start();
		Entry::edit_form_top( $this->page );
		Entry::block_editor_button();
		$this->assertSame( '', ob_get_clean(), 'other admin screens are never touched' );
	}

	public function test_block_editor_button(): void {
		set_current_screen( 'page' );
		$GLOBALS['pagenow'] = 'post.php';
		$GLOBALS['post']    = $this->page;
		require_once ABSPATH . 'wp-admin/includes/post.php';

		ob_start();
		Entry::block_editor_button();
		$html = ob_get_clean();

		if ( use_block_editor_for_post( $this->page ) ) {
			$this->assertStringContainsString( 'class="wee-builder-fab"', $html );
			$this->assertStringContainsString( esc_url( EditorPage::url( $this->page->ID ) ), $html );
		} else {
			$this->assertSame( '', $html );
		}
	}
}
