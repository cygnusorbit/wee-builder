<?php
/**
 * Pages that are not built with Wee-Builder load no Wee-Builder CSS or JS.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Frontend;

class NoAssetsOnPlainPagesTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_styles']  = null;
		$GLOBALS['wp_scripts'] = null;
		Frontend::reset();
	}

	public function tear_down(): void {
		$GLOBALS['wp_styles']  = null;
		$GLOBALS['wp_scripts'] = null;
		parent::tear_down();
	}

	public function test_plain_page_has_no_wee_builder_assets(): void {
		$post_id = self::factory()->post->create( array( 'post_content' => 'Plain words' ) );

		$this->go_to( get_permalink( $post_id ) );
		do_action( 'wp_enqueue_scripts' );
		$GLOBALS['wp_query']->the_post();
		$html = apply_filters( 'the_content', get_the_content() );

		$this->assertStringContainsString( 'Plain words', $html );
		$this->assertStringNotContainsString( 'wee-builder', $html );
		$this->assertFalse( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_style_is( Frontend::HANDLE, 'registered' ) );

		foreach ( array_merge( wp_styles()->queue, wp_scripts()->queue ) as $handle ) {
			$this->assertStringStartsNotWith( 'wee-builder', $handle );
		}
	}

	public function test_post_with_meta_flag_off_is_plain(): void {
		$post_id = self::factory()->post->create( array( 'post_content' => 'Words' ) );
		update_post_meta( $post_id, '_wee_data', '{"version":1,"root":[]}' );

		$this->go_to( get_permalink( $post_id ) );
		do_action( 'wp_enqueue_scripts' );

		$this->assertFalse( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
	}
}
