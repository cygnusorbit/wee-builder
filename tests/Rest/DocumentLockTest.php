<?php
/**
 * POST /document/<id> is refused while another user holds the post lock.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\PostLock;

class DocumentLockTest extends WP_UnitTestCase {

	private int $alice;
	private int $bob;
	private int $page;

	public function set_up(): void {
		parent::set_up();
		require_once ABSPATH . 'wp-admin/includes/post.php';

		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );

		$this->alice = self::factory()->user->create( array( 'role' => 'editor', 'display_name' => 'Alice' ) );
		$this->bob   = self::factory()->user->create( array( 'role' => 'editor', 'display_name' => 'Bob' ) );
		$this->page  = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'publish' ) );
	}

	public function tear_down(): void {
		global $wp_rest_server;
		$wp_rest_server = null;
		remove_all_filters( 'wee_builder_enforce_lock' );
		parent::tear_down();
	}

	private function save_as( int $user ): WP_REST_Response {
		wp_set_current_user( $user );
		$request = new WP_REST_Request( 'POST', '/wee-builder/v1/document/' . $this->page );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( (string) wp_json_encode( array( 'tree' => array( 'version' => 1, 'root' => array() ) ) ) );

		return rest_get_server()->dispatch( $request );
	}

	public function test_saving_without_a_lock_works(): void {
		$this->assertSame( 200, $this->save_as( $this->alice )->get_status() );
	}

	public function test_the_holder_can_save(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );

		$this->assertSame( 200, $this->save_as( $this->alice )->get_status() );
	}

	public function test_someone_else_is_refused_with_409_and_the_lock_state(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );

		$before   = (string) get_post_field( 'post_content', $this->page );
		$response = $this->save_as( $this->bob );
		$data     = $response->get_data();

		$this->assertSame( 409, $response->get_status() );
		$this->assertSame( 'wee_builder_locked', $data['code'] );
		$this->assertTrue( $data['data']['lock']['locked'] );
		$this->assertSame( 'Alice', $data['data']['lock']['name'] );
		$this->assertStringContainsString( 'Alice', $data['message'] );
		$this->assertSame( $before, (string) get_post_field( 'post_content', $this->page ) );
		$this->assertSame( '', (string) get_post_meta( $this->page, '_wee_enabled', true ) );
	}

	public function test_taking_over_moves_the_refusal_to_the_other_user(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );
		wp_set_current_user( $this->bob );
		PostLock::acquire( $this->page, true );

		$this->assertSame( 200, $this->save_as( $this->bob )->get_status() );
		$this->assertSame( 409, $this->save_as( $this->alice )->get_status() );
	}

	public function test_an_expired_lock_does_not_block(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );
		update_post_meta( $this->page, '_edit_lock', ( time() - 1000 ) . ':' . $this->alice );

		$this->assertSame( 200, $this->save_as( $this->bob )->get_status() );
	}

	public function test_the_filter_can_turn_enforcement_off(): void {
		wp_set_current_user( $this->alice );
		PostLock::acquire( $this->page );
		add_filter( 'wee_builder_enforce_lock', '__return_false' );

		$this->assertSame( 200, $this->save_as( $this->bob )->get_status() );
	}
}
