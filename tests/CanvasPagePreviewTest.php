<?php
/**
 * Canvas\PagePreview: which posts edit inside their own page.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Canvas\PagePreview;

class CanvasPagePreviewTest extends WP_UnitTestCase {

	public function test_pages_and_posts_edit_inside_their_page(): void {
		$page = self::factory()->post->create( array( 'post_type' => 'page' ) );
		$post = self::factory()->post->create();

		$this->assertTrue( PagePreview::applies( $page ) );
		$this->assertSame( array( 'page_id' => $page, 'preview' => 'true' ), PagePreview::args( $page ) );
		$this->assertSame( array( 'p' => $post, 'preview' => 'true' ), PagePreview::args( $post ) );
	}

	public function test_posts_page_keeps_the_bare_canvas(): void {
		$page = self::factory()->post->create( array( 'post_type' => 'page' ) );
		update_option( 'page_for_posts', $page );

		$this->assertFalse( PagePreview::applies( $page ) );
	}

	public function test_body_classes(): void {
		$this->assertSame( array( 'a', 'wee-canvas-body', 'wee-canvas-page' ), PagePreview::body_class( array( 'a' ) ) );
	}
}
