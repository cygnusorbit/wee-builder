<?php
/**
 * Frontend: the_content replacement and CSS for Wee-Builder posts.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Frontend;

class FrontendTest extends WP_UnitTestCase {

	private int $post_id;

	public function set_up(): void {
		parent::set_up();

		$GLOBALS['wp_styles'] = null;
		Frontend::reset();

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->post_id = self::factory()->post->create( array( 'post_type' => 'page' ) );
		Document::save( $this->post_id, json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.json' ), true ) );
	}

	public function tear_down(): void {
		$GLOBALS['wp_styles'] = null;
		Frontend::reset();
		parent::tear_down();
	}

	private function enter_loop(): void {
		$this->go_to( get_permalink( $this->post_id ) );
		$GLOBALS['wp_query']->the_post();
	}

	public function test_hooks(): void {
		$this->assertSame( 9, has_filter( 'the_content', array( Frontend::class, 'filter_content' ) ) );
		$this->assertSame( 10, has_action( 'wp_enqueue_scripts', array( Frontend::class, 'enqueue_for_queried' ) ) );
		$this->assertFalse( has_filter( 'render_block', array( 'WeeBuilder\Style\BlockStyles', 'filter_render_block' ) ) );
	}

	public function test_content_is_rendered_fresh_without_wpautop(): void {
		$this->enter_loop();

		$out = apply_filters( 'the_content', 'stored copy' );

		// Later core filters (wptexturize, wp_filter_content_tags, ...) still run, so check the parts.
		$this->assertStringContainsString( '<div class="wee-builder"><section class="wee-container wee-container--boxed wee-n-n_1a2b3c4d hero" id="intro">', $out );
		$this->assertStringContainsString( '<div class="wee-column wee-column--w-2_3 wee-n-n_000000c1"><h1 class="wee-heading wee-n-n_00000001">Welcome to Wee-Builder</h1>', $out );
		$this->assertStringNotContainsString( 'stored copy', $out );
		$this->assertStringNotContainsString( '<p><div class="wee-builder">', $out );
		$this->assertStringNotContainsString( '<p><section', $out );
		$this->assertSame( 10, has_filter( 'the_content', 'wpautop' ) );
	}

	public function test_styles_are_enqueued_with_the_document_css(): void {
		$this->enter_loop();
		do_action( 'wp_enqueue_scripts' );

		$this->assertTrue( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
		$inline = implode( '', (array) wp_styles()->get_data( Frontend::HANDLE, 'after' ) );
		$this->assertStringContainsString( '.wee-n-n_00000001{color:#222222;font-size:48px;text-align:center}', $inline );
		$this->assertStringContainsString( '.wee-n-n_000000c1{flex:0 0 calc(100% * 2 / 3 - 16px * 1 / 3)}', $inline );

		apply_filters( 'the_content', get_the_content() );
		$this->assertSame( $inline, implode( '', (array) wp_styles()->get_data( Frontend::HANDLE, 'after' ) ), 'CSS added once' );
	}

	public function test_password_protected_post_keeps_the_form(): void {
		wp_update_post( array( 'ID' => $this->post_id, 'post_password' => 'secret' ) );
		$this->enter_loop();

		$out = apply_filters( 'the_content', 'PASSWORD FORM' );

		$this->assertStringContainsString( 'PASSWORD FORM', $out );
		$this->assertStringNotContainsString( 'wee-builder', $out );
	}

	public function test_outside_the_loop_nothing_changes(): void {
		$this->go_to( get_permalink( $this->post_id ) );

		$this->assertStringContainsString( 'untouched', apply_filters( 'the_content', 'untouched' ) );
	}
}
