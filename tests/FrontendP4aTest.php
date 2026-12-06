<?php
/**
 * Frontend (P4a): global style tokens and element scripts load only on
 * Wee-Builder pages, and the counter script only where a counter renders.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Assets;
use WeeBuilder\Document;
use WeeBuilder\Frontend;
use WeeBuilder\Style\GlobalStyles;

class FrontendP4aTest extends WP_UnitTestCase {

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
		delete_option( GlobalStyles::OPTION );
		parent::tear_down();
	}

	private function page_with( string $type ): int {
		$id = self::factory()->post->create( array( 'post_type' => 'page' ) );
		Document::save(
			$id,
			array(
				'root' => array(
					array(
						'type'     => 'container',
						'children' => array(
							array(
								'type'     => 'column',
								'children' => array( array( 'type' => $type ) ),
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

	public function test_counter_page_loads_the_counter_script_and_tokens(): void {
		GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'brand', 'value' => '#ff0000' ) ) ) );

		$html = $this->visit( $this->page_with( 'counter' ) );

		$this->assertStringContainsString( 'data-wee-counter-end="100" data-wee-counter-duration="2000">100</span>', $html );
		$this->assertTrue( wp_script_is( Assets::COUNTER, 'enqueued' ) );
		$this->assertStringContainsString( 'assets/counter.js', wp_scripts()->registered[ Assets::COUNTER ]->src );
		$this->assertSame( 'defer', wp_scripts()->get_data( Assets::COUNTER, 'strategy' ) );

		$inline = implode( '', (array) wp_styles()->get_data( Frontend::HANDLE, 'after' ) );
		$this->assertStringStartsWith( ':root{--wee-color-brand:#ff0000}', $inline );
		$this->assertSame( 1, substr_count( $inline, ':root{' ), 'tokens once' );
	}

	public function test_builder_page_without_a_counter_loads_no_script(): void {
		$this->visit( $this->page_with( 'heading' ) );

		$this->assertTrue( wp_style_is( Frontend::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_script_is( Assets::COUNTER, 'enqueued' ) );
		$this->assertFalse( wp_script_is( Assets::COUNTER, 'registered' ) );
		$this->assertStringContainsString( '--wee-color-primary', implode( '', (array) wp_styles()->get_data( Frontend::HANDLE, 'after' ) ) );
	}

	public function test_counter_rendered_after_wp_head_prints_tokens_inline(): void {
		$id = $this->page_with( 'counter' );
		$this->go_to( get_permalink( $id ) );
		// As when the builder post shows up after the head (e.g. in a list).
		remove_action( 'wp_enqueue_scripts', array( Frontend::class, 'enqueue_for_queried' ) );
		do_action( 'wp_head' );
		add_action( 'wp_enqueue_scripts', array( Frontend::class, 'enqueue_for_queried' ) );
		$GLOBALS['wp_query']->the_post();

		$html = (string) apply_filters( 'the_content', get_the_content() );

		$this->assertStringContainsString( '<style id="wee-builder-css-' . $id . '">:root{--wee-color-primary', $html );
		$this->assertTrue( wp_script_is( Assets::COUNTER, 'enqueued' ) );
	}

	public function test_plain_page_loads_nothing(): void {
		$id = self::factory()->post->create( array( 'post_content' => 'Plain' ) );
		$this->visit( $id );

		$this->assertFalse( wp_script_is( Assets::COUNTER, 'registered' ) );
		$this->assertFalse( wp_style_is( Frontend::HANDLE, 'registered' ) );
	}
}
