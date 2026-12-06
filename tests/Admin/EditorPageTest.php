<?php
/**
 * Admin\EditorPage: hidden page, access check, Gutenberg-free assets,
 * standalone document.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorPage;

class EditorPageTest extends WP_UnitTestCase {

	private WP_Post $page;

	public function set_up(): void {
		parent::set_up();
		require_once ABSPATH . 'wp-admin/includes/plugin.php';
		$this->page = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_title' => 'Home' ) );
	}

	public function tear_down(): void {
		unset( $_GET['post'] );
		parent::tear_down();
	}

	private function as_role( string $role ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => $role ) ) );
	}

	private function built(): bool {
		return is_readable( WEE_BUILDER_PATH . 'build/editor/app.asset.php' ) && is_readable( WEE_BUILDER_PATH . 'build/editor/app.js' );
	}

	public function test_hidden_page_with_load_hook(): void {
		global $_registered_pages;
		$this->as_role( 'administrator' );

		EditorPage::register();

		$this->assertArrayHasKey( 'admin_page_' . EditorPage::SLUG, $_registered_pages );
		$this->assertNotFalse( has_action( 'load-admin_page_' . EditorPage::SLUG, array( EditorPage::class, 'load' ) ) );
		$this->assertSame( admin_url( 'admin.php?page=wee-editor&post=10' ), EditorPage::url( 10 ) );
	}

	public function test_load_refuses_without_access(): void {
		$this->as_role( 'subscriber' );
		$_GET['post'] = (string) $this->page->ID;
		$this->expectException( WPDieException::class );
		EditorPage::load();
	}

	public function test_load_refuses_unknown_posts(): void {
		$this->as_role( 'administrator' );
		$_GET['post'] = '999999';
		$this->expectException( WPDieException::class );
		EditorPage::load();
	}

	public function test_assets_are_gutenberg_free(): void {
		if ( ! $this->built() ) {
			$this->markTestSkipped( 'Run npm run build first.' );
		}
		$this->as_role( 'administrator' );

		$this->assertTrue( EditorPage::enqueue( $this->page ) );

		$scripts = wp_scripts();
		$this->assertTrue( wp_script_is( EditorPage::HANDLE, 'enqueued' ) );
		$this->assertContains( 'wp-api-fetch', $scripts->registered[ EditorPage::HANDLE ]->deps );
		$this->assertContains( 'wp-element', $scripts->registered[ EditorPage::HANDLE ]->deps );
		$this->assertTrue( wp_style_is( EditorPage::HANDLE, 'enqueued' ) );
		$this->assertSame( 'replace', wp_styles()->get_data( EditorPage::HANDLE, 'rtl' ) );
		$this->assertSame( 1, did_action( 'wp_enqueue_media' ) );

		$scripts->all_deps( $scripts->queue );
		$styles = wp_styles();
		$styles->all_deps( $styles->queue );
		foreach ( EditorPage::FORBIDDEN_HANDLES as $handle ) {
			$this->assertNotContains( $handle, $scripts->to_do, "script $handle" );
			$this->assertNotContains( $handle, $styles->to_do, "style $handle" );
		}

		$before = implode( "\n", (array) $scripts->get_data( EditorPage::HANDLE, 'before' ) );
		$this->assertStringContainsString( 'window.weeEditorConfig = {', $before );
		$this->assertStringContainsString( '"postId":' . $this->page->ID, $before );
	}

	public function test_config_script_cannot_break_out_of_the_script_tag(): void {
		$this->as_role( 'administrator' );
		$evil = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_title' => '</script><script>alert(1)</script>' ) );

		$script = EditorPage::config_script( $evil );

		$this->assertStringNotContainsString( '</script>', $script );
		$this->assertStringNotContainsString( '<script', $script );
	}

	public function test_document(): void {
		if ( ! $this->built() ) {
			$this->markTestSkipped( 'Run npm run build first.' );
		}
		$this->as_role( 'administrator' );
		EditorPage::enqueue( $this->page );

		$html = EditorPage::document( $this->page );

		$this->assertStringStartsWith( '<!DOCTYPE html>', ltrim( $html ) );
		$this->assertStringContainsString( '<title>Wee-Builder: Home</title>', $html );
		$this->assertStringContainsString( '<div id="wee-editor-root"></div>', $html );
		$this->assertStringContainsString( 'build/editor/app.js', $html );
		$this->assertStringContainsString( 'build/editor/app.css', $html );
		$this->assertStringContainsString( 'window.weeEditorConfig', $html );
		$this->assertStringNotContainsString( 'adminmenumain', $html );
		$this->assertStringNotContainsString( 'id="wpadminbar"', $html );
		$this->assertStringNotContainsString( 'block-editor', $html );
		$this->assertLessThan( strpos( $html, 'build/editor/app.js' ), strpos( $html, 'window.weeEditorConfig' ) );
	}
}
