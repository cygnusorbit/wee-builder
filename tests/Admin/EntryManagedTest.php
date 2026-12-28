<?php
/**
 * Admin\Entry: the "Use this" bubble for builder pages opened in the classic
 * or block editor (wee-patch-1472; there is no warning notice any more).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\Entry;
use WeeBuilder\Document;

class EntryManagedTest extends WP_UnitTestCase {

	private WP_Post $page;

	public function set_up(): void {
		parent::set_up();
		require_once ABSPATH . 'wp-admin/includes/post.php';
		$this->page = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_title' => 'Home' ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
		set_current_screen( 'page' );
		$GLOBALS['pagenow'] = 'post.php';
		$GLOBALS['post']    = $this->page;
	}

	public function tear_down(): void {
		$GLOBALS['pagenow'] = 'index.php';
		unset( $GLOBALS['post'] );
		set_current_screen( 'front' );
		remove_all_filters( 'use_block_editor_for_post' );
		parent::tear_down();
	}

	private static function capture( callable $fn ): string {
		ob_start();
		$fn();
		return (string) ob_get_clean();
	}

	private function enable(): void {
		update_post_meta( $this->page->ID, '_wee_enabled', '1' );
		$this->assertTrue( Document::is_enabled( $this->page->ID ) );
	}

	public function test_no_warning_notice(): void {
		Entry::hooks();
		$this->assertFalse( has_action( 'admin_notices', array( Entry::class, 'managed_notice' ) ) );
		$this->assertFalse( method_exists( Entry::class, 'managed_notice' ) );
	}

	public function test_no_bubble_for_ordinary_pages(): void {
		add_filter( 'use_block_editor_for_post', '__return_false' );
		$this->assertStringNotContainsString( 'wee-use-bubble', self::capture( fn() => Entry::edit_form_top( $this->page ) ) );
		add_filter( 'use_block_editor_for_post', '__return_true' );
		$this->assertStringNotContainsString( 'wee-use-bubble', self::capture( array( Entry::class, 'block_editor_button' ) ) );
	}

	public function test_classic_editor_bubble(): void {
		$this->enable();
		add_filter( 'use_block_editor_for_post', '__return_false' );
		$html = self::capture( fn() => Entry::edit_form_top( $this->page ) );
		$this->assertStringContainsString( '<span class="wee-use-bubble">Use this</span></p>', $html );
		$this->assertStringContainsString( 'prefers-reduced-motion', $html );
		$this->assertStringContainsString( 'page=wee-editor', $html );
	}

	public function test_block_editor_bubble_and_button(): void {
		$this->enable();
		add_filter( 'use_block_editor_for_post', '__return_true' );
		$html = self::capture( array( Entry::class, 'block_editor_button' ) );
		$this->assertStringContainsString( '<span class="wee-use-bubble">Use this</span>', $html );
		$this->assertStringNotContainsString( 'role="status"', $html );
		$this->assertStringContainsString( 'class="wee-builder-fab"', $html );
	}
}
