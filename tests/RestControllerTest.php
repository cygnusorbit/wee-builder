<?php
/**
 * Rest\DocumentController: routes, permissions, limits.
 *
 * @package WeeBuilder
 */

class RestControllerTest extends WP_UnitTestCase {

	private const ROUTE = '/wee-builder/v1/document/';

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

	private function post( int $id, string $body ): WP_REST_Response {
		$request = new WP_REST_Request( 'POST', self::ROUTE . $id );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( $body );

		return rest_get_server()->dispatch( $request );
	}

	private function as_role( string $role ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => $role ) ) );
	}

	public function test_route_is_registered(): void {
		$this->assertArrayHasKey( '/wee-builder/v1/document/(?P<id>\d+)', rest_get_server()->get_routes() );
	}

	public function test_admin_can_read_and_save(): void {
		$this->as_role( 'administrator' );

		$get = rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE . $this->page ) );
		$this->assertSame( 200, $get->get_status() );
		$this->assertSame( array( 'version' => 1, 'root' => array() ), $get->get_data()['tree'] );
		$this->assertArrayHasKey( 'nonce', $get->get_data() );

		$save = $this->post( $this->page, wp_json_encode( array( 'tree' => self::basic() ) ) );
		$this->assertSame( 200, $save->get_status() );
		$this->assertTrue( $save->get_data()['saved'] );
		$this->assertSame( \WeeBuilderTests\Html::normalize_deep( self::basic() ), \WeeBuilderTests\Html::normalize_deep( $save->get_data()['tree'] ) );
		$this->assertSame( strlen( get_post_field( 'post_content', $this->page ) ), $save->get_data()['html_length'] );
	}

	public function test_permissions(): void {
		wp_set_current_user( 0 );
		$this->assertSame( 401, rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE . $this->page ) )->get_status() );

		$this->as_role( 'subscriber' );
		$this->assertSame( 403, rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE . $this->page ) )->get_status() );
		$this->assertSame( 403, $this->post( $this->page, '{"tree":{"root":[]}}' )->get_status() );

		$this->as_role( 'administrator' );
		$this->assertSame( 404, rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE . '999999' ) )->get_status() );

		$attachment = self::factory()->attachment->create_object(
			array(
				'file'           => 'image.jpg',
				'post_parent'    => 0,
				'post_mime_type' => 'image/jpeg',
				'post_type'      => 'attachment',
			)
		);
		$this->assertSame( 403, rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE . $attachment ) )->get_status() );
	}

	public function test_limits_and_bad_bodies(): void {
		$this->as_role( 'administrator' );

		$big = wp_json_encode(
			array(
				'tree' => array( 'version' => 1, 'root' => array() ),
				'pad'  => str_repeat( 'x', 2 * 1024 * 1024 ),
			)
		);
		$this->assertSame( 413, $this->post( $this->page, $big )->get_status() );
		$this->assertSame( 400, $this->post( $this->page, '{"nope":1}' )->get_status() );
		$this->assertFalse( WeeBuilder\Document::is_enabled( $this->page ) );
	}
}
