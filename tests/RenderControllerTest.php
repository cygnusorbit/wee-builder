<?php
/**
 * Rest\RenderController: POST /wee-builder/v1/render.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;

class RenderControllerTest extends WP_UnitTestCase {

	private const ROUTE = '/wee-builder/v1/render';

	private int $page;

	public function set_up(): void {
		parent::set_up();

		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );

		$this->page = self::factory()->post->create( array( 'post_type' => 'page' ) );
	}

	public function tear_down(): void {
		global $wp_rest_server;
		$wp_rest_server = null;
		parent::tear_down();
	}

	private static function basic(): array {
		return json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.json' ), true );
	}

	private function render( string $body ): WP_REST_Response {
		$request = new WP_REST_Request( 'POST', self::ROUTE );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( $body );

		return rest_get_server()->dispatch( $request );
	}

	private function as_role( string $role ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => $role ) ) );
	}

	public function test_route_is_registered(): void {
		$this->assertArrayHasKey( self::ROUTE, rest_get_server()->get_routes() );
	}

	public function test_renders_editor_markup_without_saving(): void {
		$this->as_role( 'editor' );
		$before = get_post_field( 'post_content', $this->page );

		$response = $this->render( wp_json_encode( array( 'post_id' => $this->page, 'tree' => self::basic() ) ) );

		$this->assertSame( 200, $response->get_status() );
		$data = $response->get_data();
		$this->assertSame( array( 'html', 'css' ), array_keys( $data ) );
		$this->assertStringContainsString( 'data-wee-id="n_1a2b3c4d" data-wee-type="container"', $data['html'] );
		$this->assertStringContainsString( 'data-wee-type="heading"', $data['html'] );
		$this->assertStringContainsString( '.wee-n-n_1a2b3c4d{', $data['css'] );
		$this->assertSame( $before, get_post_field( 'post_content', $this->page ) );
		$this->assertSame( '', get_post_meta( $this->page, Document::META_DATA, true ) );
		$this->assertFalse( Document::is_enabled( $this->page ) );
	}

	public function test_empty_tree_and_bad_input(): void {
		$this->as_role( 'administrator' );

		$empty = $this->render( wp_json_encode( array( 'post_id' => $this->page, 'tree' => array( 'root' => array() ) ) ) );
		$this->assertSame( 200, $empty->get_status() );
		// An empty page still gets the global style tokens (P4a).
		$this->assertSame( array( 'html' => '', 'css' => WeeBuilder\Style\GlobalStyles::css() ), $empty->get_data() );

		$this->assertSame( 400, $this->render( wp_json_encode( array( 'post_id' => $this->page ) ) )->get_status() );
		$this->assertSame( 400, $this->render( wp_json_encode( array( 'tree' => array( 'root' => array() ) ) ) )->get_status() );
		$this->assertSame( 400, $this->render( wp_json_encode( array( 'post_id' => $this->page, 'tree' => 'x' ) ) )->get_status() );

		$big = '{"post_id":' . $this->page . ',"tree":{"root":[]},"pad":"' . str_repeat( 'a', 2097152 ) . '"}';
		$this->assertSame( 413, $this->render( $big )->get_status() );
	}

	public function test_permissions(): void {
		$body = wp_json_encode( array( 'post_id' => $this->page, 'tree' => self::basic() ) );

		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->render( $body )->get_status() );

		$this->as_role( 'subscriber' );
		$this->assertSame( 403, $this->render( $body )->get_status() );

		$this->as_role( 'contributor' );
		$this->assertSame( 403, $this->render( $body )->get_status(), 'contributors cannot edit other people\'s pages' );

		$this->as_role( 'administrator' );
		$this->assertSame( 404, $this->render( wp_json_encode( array( 'post_id' => 999999, 'tree' => self::basic() ) ) )->get_status() );
	}
}
