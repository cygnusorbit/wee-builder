<?php
/**
 * With Wee-Builder's hooks gone (deactivated plugin), the HTML stored in
 * post_content still shows the page text.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Frontend;

class DeactivationHtmlTest extends WP_UnitTestCase {

	public function tear_down(): void {
		Frontend::hooks();
		parent::tear_down();
	}

	public function test_text_stays_visible_without_the_plugin_hooks(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$post_id = self::factory()->post->create( array( 'post_type' => 'page' ) );
		Document::save( $post_id, json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.json' ), true ) );

		remove_filter( 'the_content', array( Frontend::class, 'filter_content' ), 9 );
		remove_action( 'wp_enqueue_scripts', array( Frontend::class, 'enqueue_for_queried' ) );

		$this->go_to( get_permalink( $post_id ) );
		$GLOBALS['wp_query']->the_post();
		$html = apply_filters( 'the_content', get_the_content() );

		$this->assertStringContainsString( 'Welcome to Wee-Builder', $html );
		$this->assertStringContainsString( 'Hello <strong>world</strong>', $html );
		$this->assertStringContainsString( 'Get started', $html );
		$this->assertStringContainsString( 'href="https://example.com/start"', $html );
		$this->assertStringNotContainsString( 'wp:wee', $html );
	}
}
