<?php
/**
 * Frontend::embed(): a builder post as markup for any place (Pro theme templates).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Frontend;

class FrontendEmbedTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_styles'] = null;
		Frontend::reset();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function tear_down(): void {
		$GLOBALS['wp_styles'] = null;
		Frontend::reset();
		parent::tear_down();
	}

	private function builder_post(): int {
		$id = self::factory()->post->create( array( 'post_type' => 'page' ) );
		Document::save( $id, json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.json' ), true ) );

		return $id;
	}

	public function test_a_builder_post_is_embedded_with_its_css(): void {
		$id   = $this->builder_post();
		$html = Frontend::embed( $id );

		$this->assertStringStartsWith( '<div class="wee-builder">', $html );
		$this->assertStringContainsString( 'Welcome to Wee-Builder', $html );
		$this->assertTrue( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
	}

	public function test_a_plain_post_gives_nothing_and_loads_nothing(): void {
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_content' => 'Plain' ) );

		$this->assertSame( '', Frontend::embed( $id ) );
		$this->assertFalse( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
	}

	public function test_the_css_is_printed_once_per_request(): void {
		$id = $this->builder_post();

		do_action( 'wp_head' );
		$first  = Frontend::embed( $id );
		$second = Frontend::embed( $id );

		$this->assertStringContainsString( '<style id="wee-builder-css-' . $id . '">', $first );
		$this->assertStringNotContainsString( '<style', $second );
		$this->assertStringContainsString( 'Welcome to Wee-Builder', $second );
	}

	public function test_fresh_renders_again_while_css_is_printed_once(): void {
		$id   = $this->builder_post();
		$one  = Frontend::embed( $id );
		$two  = Frontend::embed( $id, true );

		$this->assertStringContainsString( 'wee-builder', $one );
		$this->assertStringContainsString( 'wee-builder', $two );
		$this->assertSame( 0, substr_count( $two, '<style' ), 'css only once per request' );
	}
}
