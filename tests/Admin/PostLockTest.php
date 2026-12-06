<?php
/**
 * Admin\PostLock: WordPress post lock for the editor (two editors warn).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorConfig;
use WeeBuilder\Admin\PostLock;

class PostLockTest extends WP_UnitTestCase {

	private int $alice;
	private int $bob;
	private int $page;

	public function set_up(): void {
		parent::set_up();
		require_once ABSPATH . 'wp-admin/includes/post.php';
		$this->alice = self::factory()->user->create( array( 'role' => 'editor', 'display_name' => 'Alice' ) );
		$this->bob   = self::factory()->user->create( array( 'role' => 'editor', 'display_name' => 'Bob' ) );
		$this->page  = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'publish' ) );
		PostLock::hooks();
		do_action( 'rest_api_init' );
	}

	public function tear_down(): void {
		unset( $_GET[ PostLock::TAKE_OVER ], $_GET['_wpnonce'] );
		parent::tear_down();
	}

	public function test_first_editor_takes_the_lock(): void {
		wp_set_current_user( $this->alice );
		$state = PostLock::acquire( $this->page );

		$this->assertFalse( $state['locked'] );
		$this->assertSame( '', $state['takeOverUrl'] );
		$this->assertSame( PostLock::INTERVAL, $state['interval'] );
		$lock = explode( ':', (string) get_post_meta( $this->page, '_edit_lock', true ) );
		$this->assertSame( (string) $this->alice, $lock[1] );
	}

	public function test_second_editor_sees_who_holds_it_and_does_not_steal_it(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );

		wp_set_current_user( $this->bob );
		$state = PostLock::acquire( $this->page );

		$this->assertTrue( $state['locked'] );
		$this->assertSame( 'Alice', $state['name'] );
		$this->assertStringContainsString( 'take_over=1', $state['takeOverUrl'] );
		$this->assertStringContainsString( '_wpnonce=', $state['takeOverUrl'] );
		$this->assertStringNotContainsString( '&amp;', $state['takeOverUrl'] );
		$this->assertStringContainsString( 'page=wee-editor&post=' . $this->page . '&', $state['takeOverUrl'] );
		$this->assertSame( (string) $this->alice, explode( ':', (string) get_post_meta( $this->page, '_edit_lock', true ) )[1] );
		$this->assertSame( $state, EditorConfig::build( get_post( $this->page ) )['lock'] );
	}

	public function test_open_takes_over_and_asks_for_the_clean_url(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );

		wp_set_current_user( $this->bob );
		// Without take over: Alice keeps it, no redirect.
		$this->assertSame( '', PostLock::open( $this->page ) );
		$this->assertSame( (string) $this->alice, explode( ':', (string) get_post_meta( $this->page, '_edit_lock', true ) )[1] );

		$url = PostLock::state( $this->page )['takeOverUrl'];
		parse_str( (string) wp_parse_url( $url, PHP_URL_QUERY ), $args );
		$_GET[ PostLock::TAKE_OVER ] = $args[ PostLock::TAKE_OVER ];
		$_GET['_wpnonce']            = $args['_wpnonce'];

		$clean = PostLock::open( $this->page );

		$this->assertSame( \WeeBuilder\Admin\EditorPage::url( $this->page ), $clean );
		$this->assertStringNotContainsString( 'take_over', $clean );
		$this->assertStringNotContainsString( '_wpnonce', $clean );
		$this->assertSame( (string) $this->bob, explode( ':', (string) get_post_meta( $this->page, '_edit_lock', true ) )[1] );
		$this->assertFalse( PostLock::state( $this->page )['locked'] );
	}

	public function test_open_with_a_bad_nonce_does_not_take_over_or_redirect(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );
		wp_set_current_user( $this->bob );
		$_GET[ PostLock::TAKE_OVER ] = '1';
		$_GET['_wpnonce']            = 'nope';

		$this->assertSame( '', PostLock::open( $this->page ) );
		$this->assertSame( (string) $this->alice, explode( ':', (string) get_post_meta( $this->page, '_edit_lock', true ) )[1] );
	}

	public function test_editor_page_redirects_after_a_take_over(): void {
		$src = (string) file_get_contents( dirname( __DIR__, 2 ) . '/src/Admin/EditorPage.php' );

		$this->assertStringContainsString( 'PostLock::open(', $src );
		$this->assertMatchesRegularExpression( '/wp_safe_redirect\(\s*\$clean/', $src );
	}

	public function test_take_over_needs_a_valid_nonce(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );
		wp_set_current_user( $this->bob );

		$_GET[ PostLock::TAKE_OVER ] = '1';
		$_GET['_wpnonce']            = 'bad';
		$this->assertFalse( PostLock::take_over_requested( $this->page ) );

		$_GET['_wpnonce'] = wp_create_nonce( PostLock::TAKE_OVER . '_' . $this->page );
		$this->assertTrue( PostLock::take_over_requested( $this->page ) );
		$this->assertFalse( PostLock::take_over_requested( $this->page + 1 ) );

		$state = PostLock::acquire( $this->page, true );
		$this->assertFalse( $state['locked'] );

		wp_set_current_user( $this->alice );
		$this->assertSame( 'Bob', PostLock::state( $this->page )['name'] );
	}

	public function test_expired_locks_are_free(): void {
		update_post_meta( $this->page, '_edit_lock', ( time() - 1000 ) . ':' . $this->alice );
		wp_set_current_user( $this->bob );
		$this->assertFalse( PostLock::acquire( $this->page )['locked'] );
	}

	public function test_rest_refresh(): void {
		wp_set_current_user( $this->alice );
		$response = rest_get_server()->dispatch( new WP_REST_Request( 'POST', '/wee-builder/v1/lock/' . $this->page ) );
		$this->assertSame( 200, $response->get_status() );
		$this->assertFalse( $response->get_data()['locked'] );

		wp_set_current_user( $this->bob );
		$response = rest_get_server()->dispatch( new WP_REST_Request( 'POST', '/wee-builder/v1/lock/' . $this->page ) );
		$this->assertTrue( $response->get_data()['locked'] );
		$this->assertSame( 'Alice', $response->get_data()['name'] );
	}

	public function test_rest_refuses_without_access(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$response = rest_get_server()->dispatch( new WP_REST_Request( 'POST', '/wee-builder/v1/lock/' . $this->page ) );
		$this->assertSame( 403, $response->get_status() );

		wp_set_current_user( 0 );
		$response = rest_get_server()->dispatch( new WP_REST_Request( 'POST', '/wee-builder/v1/lock/' . $this->page ) );
		$this->assertSame( 401, $response->get_status() );

		wp_set_current_user( $this->alice );
		$response = rest_get_server()->dispatch( new WP_REST_Request( 'POST', '/wee-builder/v1/lock/999999' ) );
		$this->assertSame( 404, $response->get_status() );
	}
}
