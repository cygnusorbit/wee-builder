<?php
/**
 * Publish / Save Draft through the document route (patch 317).
 *
 * @package WeeBuilder
 */

class DocumentStatusTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );
	}

	public function tear_down(): void {
		global $wp_rest_server;
		$wp_rest_server = null;
		parent::tear_down();
	}

	private function save( int $id, ?string $status ): array {
		$body = array( 'tree' => array( 'version' => 1, 'root' => array() ) );
		if ( null !== $status ) {
			$body['status'] = $status;
		}
		$request = new WP_REST_Request( 'POST', '/wee-builder/v1/document/' . $id );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( (string) wp_json_encode( $body ) );
		$response = rest_do_request( $request );
		return array( $response->get_status(), (array) $response->get_data() );
	}

	public function test_publish_then_back_to_draft(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'draft' ) );

		list( $code, $data ) = $this->save( $id, null );
		$this->assertSame( 200, $code );
		$this->assertSame( 'draft', $data['status'] );

		list( $code, $data ) = $this->save( $id, 'publish' );
		$this->assertSame( 200, $code );
		$this->assertSame( 'publish', $data['status'] );
		$this->assertSame( 'publish', get_post_status( $id ) );
		$this->assertNotSame( '', $data['viewUrl'] );

		list( , $data ) = $this->save( $id, 'draft' );
		$this->assertSame( 'draft', $data['status'] );
	}

	public function test_unknown_status_is_ignored(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'draft' ) );

		list( , $data ) = $this->save( $id, 'trash' );
		$this->assertSame( 'draft', $data['status'] );
	}

	public function test_contributor_cannot_publish(): void {
		$user = self::factory()->user->create( array( 'role' => 'contributor' ) );
		wp_set_current_user( $user );
		$id = self::factory()->post->create( array( 'post_type' => 'post', 'post_status' => 'draft', 'post_author' => $user ) );

		list( $code ) = $this->save( $id, 'publish' );
		$this->assertContains( $code, array( 401, 403 ) );
		$this->assertSame( 'draft', get_post_status( $id ) );
	}
}
