<?php
/**
 * Admin\Entry (P3): "managed by Wee-Builder" notice for builder pages
 * opened in the classic or block editor.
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

	public function test_hooked(): void {
		Entry::hooks();
		$this->assertSame( 10, has_action( 'admin_notices', array( Entry::class, 'managed_notice' ) ) );
	}

	public function test_no_notice_for_ordinary_pages(): void {
		add_filter( 'use_block_editor_for_post', '__return_false' );
		$this->assertSame( '', self::capture( array( Entry::class, 'managed_notice' ) ) );
		add_filter( 'use_block_editor_for_post', '__return_true' );
		$this->assertStringNotContainsString( 'wee-builder-managed', self::capture( array( Entry::class, 'block_editor_button' ) ) );
	}

	public function test_classic_editor_notice(): void {
		$this->enable();
		add_filter( 'use_block_editor_for_post', '__return_false' );
		$html = self::capture( array( Entry::class, 'managed_notice' ) );
		$this->assertStringContainsString( 'notice notice-warning wee-builder-managed-notice', $html );
		$this->assertStringNotContainsString( 'is-dismissible', $html );
		$this->assertStringContainsString( 'page=wee-editor', $html );
	}

	public function test_block_editor_banner_and_button(): void {
		$this->enable();
		add_filter( 'use_block_editor_for_post', '__return_true' );
		$this->assertSame( '', self::capture( array( Entry::class, 'managed_notice' ) ) );
		$html = self::capture( array( Entry::class, 'block_editor_button' ) );
		$this->assertStringContainsString( 'class="wee-builder-managed" role="status"', $html );
		$this->assertStringContainsString( 'class="wee-builder-fab"', $html );
	}

	public function test_never_on_a_new_page_or_without_rights(): void {
		$this->enable();
		add_filter( 'use_block_editor_for_post', '__return_false' );
		// A new page (patch 915 shows the entry button there) is never managed yet.
		$GLOBALS['pagenow'] = 'post-new.php';
		$GLOBALS['post']    = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_status' => 'auto-draft' ) );
		$this->assertSame( '', self::capture( array( Entry::class, 'managed_notice' ) ) );
		$GLOBALS['pagenow'] = 'post.php';
		$GLOBALS['post']    = $this->page;
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertSame( '', self::capture( array( Entry::class, 'managed_notice' ) ) );
	}
}
