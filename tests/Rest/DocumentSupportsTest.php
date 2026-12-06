<?php
/**
 * The document REST routes follow the same support rule as the editor screen.
 *
 * @package WeeBuilder
 */

class DocumentSupportsTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		register_post_type( 'wee_private_t', array( 'public' => false, 'show_ui' => false, 'supports' => array( 'title', 'editor' ) ) );
	}

	public function tear_down(): void {
		global $wp_rest_server;
		$wp_rest_server = null;
		unregister_post_type( 'wee_private_t' );
		remove_all_filters( 'wee_builder_supports_post' );
		parent::tear_down();
	}

	private function save( int $id ): int {
		$request = new WP_REST_Request( 'POST', '/wee-builder/v1/document/' . $id );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( (string) wp_json_encode( array( 'tree' => array( 'version' => 1, 'root' => array() ) ) ) );

		return rest_get_server()->dispatch( $request )->get_status();
	}

	public function test_a_private_type_is_refused_by_default(): void {
		$id = self::factory()->post->create( array( 'post_type' => 'wee_private_t' ) );
		$this->assertSame( 403, $this->save( $id ) );
	}

	public function test_an_add_on_can_allow_its_own_type(): void {
		add_filter( 'wee_builder_supports_post', fn( $s, $post ) => 'wee_private_t' === $post->post_type ? true : $s, 10, 2 );
		$id = self::factory()->post->create( array( 'post_type' => 'wee_private_t' ) );
		$this->assertSame( 200, $this->save( $id ) );
	}

	public function test_attachments_stay_refused(): void {
		$id = self::factory()->attachment->create();
		$this->assertSame( 403, $this->save( $id ) );
	}
}
