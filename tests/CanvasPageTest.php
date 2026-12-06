<?php
/**
 * Canvas\CanvasPage: URL, nonce and access check, document.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Canvas\CanvasPage;
use WeeBuilder\Frontend;

class CanvasPageTest extends WP_UnitTestCase {

	private int $page;

	public function set_up(): void {
		parent::set_up();
		$this->page = self::factory()->post->create( array( 'post_type' => 'page' ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function tear_down(): void {
		unset( $_GET[ CanvasPage::QUERY_ARG ], $_GET['_wpnonce'] );
		remove_filter( 'show_admin_bar', '__return_false' );
		remove_action( 'wp_enqueue_scripts', array( CanvasPage::class, 'enqueue' ), 100 );
		Frontend::hooks();
		parent::tear_down();
	}

	private function request_from( string $url ): void {
		parse_str( (string) wp_parse_url( $url, PHP_URL_QUERY ), $args );
		$_GET[ CanvasPage::QUERY_ARG ] = $args[ CanvasPage::QUERY_ARG ];
		$_GET['_wpnonce']              = $args['_wpnonce'];
	}

	public function test_hooked_before_the_admin_bar(): void {
		$this->assertSame( -100, has_action( 'template_redirect', array( CanvasPage::class, 'maybe_serve' ) ) );
	}

	public function test_url_is_on_the_home_url_with_a_nonce(): void {
		$url = CanvasPage::url( $this->page );

		$this->assertStringStartsWith( home_url( '/' ), $url );
		$this->request_from( $url );
		$this->assertSame( $this->page, CanvasPage::requested_id() );
		$this->assertSame( 1, wp_verify_nonce( $_GET['_wpnonce'], CanvasPage::nonce_action( $this->page ) ) );
		$this->assertTrue( CanvasPage::check( $this->page ) );
	}

	public function test_check_rejects_bad_nonces_and_users(): void {
		$_GET['_wpnonce'] = 'nope';
		$this->assertSame( 403, CanvasPage::check( $this->page )->get_error_data()['status'] );

		$_GET['_wpnonce'] = wp_create_nonce( CanvasPage::nonce_action( $this->page + 1 ) );
		$this->assertInstanceOf( WP_Error::class, CanvasPage::check( $this->page ), 'nonce of another post' );

		$this->request_from( CanvasPage::url( $this->page ) );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertInstanceOf( WP_Error::class, CanvasPage::check( $this->page ) );
	}

	public function test_no_query_arg_does_nothing(): void {
		ob_start();
		CanvasPage::maybe_serve();
		$this->assertSame( '', ob_get_clean() );
	}

	public function test_bad_request_dies(): void {
		$_GET[ CanvasPage::QUERY_ARG ] = (string) $this->page;
		$_GET['_wpnonce']              = 'nope';
		$this->expectException( WPDieException::class );
		CanvasPage::maybe_serve();
	}

	public function test_document(): void {
		CanvasPage::prepare();

		$this->assertFalse( has_action( 'wp_enqueue_scripts', array( Frontend::class, 'enqueue_for_queried' ) ) );
		$this->assertFalse( apply_filters( 'show_admin_bar', true ) );

		$html = CanvasPage::document();

		$this->assertStringStartsWith( '<!DOCTYPE html>', ltrim( $html ) );
		$this->assertStringContainsString( '<div id="wee-canvas-root" class="wee-builder"></div>', $html );
		$this->assertStringContainsString( 'assets/canvas.js', $html );
		$this->assertStringContainsString( 'assets/canvas.css', $html );
		$this->assertStringContainsString( 'assets/frontend.css', $html );
		$this->assertStringContainsString( 'class="wee-canvas-body', $html );
		$this->assertStringNotContainsString( 'id="wpadminbar"', $html );
		$this->assertTrue( wp_script_is( CanvasPage::HANDLE, 'done' ) );
	}
}
