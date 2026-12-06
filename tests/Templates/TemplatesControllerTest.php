<?php
/**
 * Rest\TemplatesController + Templates\Library: list, read, create, delete,
 * permissions, sanitizing and id regeneration.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Templates\Library;
use WeeBuilder\Templates\PostType;

class TemplatesControllerTest extends WP_UnitTestCase {

	private const ROUTE = '/wee-builder/v1/templates';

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

	private function as_role( string $role ): int {
		$id = self::factory()->user->create( array( 'role' => $role ) );
		wp_set_current_user( $id );

		return $id;
	}

	private static function section( string $heading = 'Hello', string $id = 'n_aaaaaaa1' ): array {
		return array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => $id,
					'type'     => 'container',
					'children' => array(
						array(
							'id'       => 'n_aaaaaaa2',
							'type'     => 'column',
							'children' => array(
								array(
									'id'      => 'n_aaaaaaa3',
									'type'    => 'heading',
									'content' => array( 'text' => $heading ),
								),
								array(
									'id'   => 'n_aaaaaaa4',
									'type' => 'no-such-element',
								),
							),
						),
					),
				),
				array(
					'type' => 'container',
				),
			),
		);
	}

	private function request( string $method, string $route, ?array $body = null ): WP_REST_Response {
		$request = new WP_REST_Request( $method, $route );
		if ( null !== $body ) {
			$request->set_header( 'Content-Type', 'application/json' );
			$request->set_body( (string) wp_json_encode( $body ) );
		}

		return rest_get_server()->dispatch( $request );
	}

	private function create( string $title = 'My section', array $tree = array() ): array {
		$response = $this->request(
			'POST',
			self::ROUTE,
			array(
				'title' => $title,
				'kind'  => 'section',
				'tree'  => array() === $tree ? self::section() : $tree,
			)
		);
		$this->assertSame( 201, $response->get_status(), wp_json_encode( $response->get_data() ) );

		return $response->get_data()['template'];
	}

	public function test_post_type_is_private(): void {
		$type = get_post_type_object( PostType::NAME );

		$this->assertNotNull( $type );
		$this->assertFalse( $type->public );
		$this->assertFalse( $type->publicly_queryable );
		$this->assertFalse( $type->show_ui );
		$this->assertFalse( $type->show_in_rest );
		$this->assertTrue( $type->exclude_from_search );
		$this->assertFalse( $type->rewrite );
	}

	public function test_create_sanitizes_and_regenerates_ids(): void {
		$this->as_role( 'editor' );

		$template = $this->create( '  <b>Hero</b> section  ', self::section( '<script>x</script>Hi' ) );

		$this->assertSame( 'Hero section', $template['title'] );
		$this->assertSame( 'section', $template['kind'] );
		$this->assertSame( 'saved', $template['source'] );
		$this->assertSame( array( 'heading' ), $template['preview'] );

		$tree = $template['tree'];
		$this->assertCount( 1, $tree['root'], 'a section keeps its first container' );
		$this->assertNotSame( 'n_aaaaaaa1', $tree['root'][0]['id'], 'ids are regenerated' );
		$this->assertMatchesRegularExpression( '/\An_[0-9a-f]{8}\z/', $tree['root'][0]['id'] );
		$column = $tree['root'][0]['children'][0];
		$this->assertCount( 1, $column['children'], 'unknown element dropped' );
		$this->assertSame( 'Hi', $column['children'][0]['content']['text'] );

		$post = get_post( $template['id'] );
		$this->assertSame( PostType::NAME, $post->post_type );
		$this->assertSame( 'section', get_post_meta( $post->ID, PostType::META_KIND, true ) );
		$this->assertSame( $tree, json_decode( get_post_meta( $post->ID, Document::META_DATA, true ), true ) );
		$this->assertFalse( Document::is_enabled( $post->ID ), 'a template is not a builder page' );
	}

	public function test_page_kind_keeps_every_container(): void {
		$this->as_role( 'editor' );

		$response = $this->request( 'POST', self::ROUTE, array( 'title' => 'Page', 'kind' => 'page', 'tree' => self::section() ) );

		$this->assertSame( 201, $response->get_status() );
		$this->assertCount( 2, $response->get_data()['template']['tree']['root'] );
		$this->assertSame( 'page', $response->get_data()['template']['kind'] );
	}

	public function test_create_rejects_bad_input(): void {
		$this->as_role( 'editor' );

		$this->assertSame( 400, $this->request( 'POST', self::ROUTE, array( 'title' => '   ', 'tree' => self::section() ) )->get_status() );
		$this->assertSame( 400, $this->request( 'POST', self::ROUTE, array( 'title' => 'X', 'tree' => 'nope' ) )->get_status() );
		$this->assertSame( 400, $this->request( 'POST', self::ROUTE, array( 'title' => 'X', 'tree' => array( 'root' => array( array( 'type' => 'heading' ) ) ) ) )->get_status(), 'no container' );

		$request = new WP_REST_Request( 'POST', self::ROUTE );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( '{"title":"Big","tree":{"root":[]},"pad":"' . str_repeat( 'x', 2100000 ) . '"}' );
		$this->assertSame( 413, rest_get_server()->dispatch( $request )->get_status() );
	}

	public function test_list_and_read(): void {
		$this->as_role( 'editor' );
		$first  = $this->create( 'First' );
		$second = $this->create( 'Second' );
		wp_update_post( array( 'ID' => $first['id'], 'post_date' => '2020-01-01 00:00:00' ) );

		// A site that opens the library to contributors (filter): they read, never delete.
		add_filter( 'wee_builder_templates_cap', static fn() => 'edit_posts' );
		$this->as_role( 'contributor' );
		$response = $this->request( 'GET', self::ROUTE );

		$this->assertSame( 200, $response->get_status() );
		$data = $response->get_data();
		$this->assertSame( array( 'templates', 'starters' ), array_keys( $data ) );
		$this->assertSame( array( 'Second', 'First' ), wp_list_pluck( $data['templates'], 'title' ) );
		$this->assertArrayNotHasKey( 'tree', $data['templates'][0], 'the list carries no trees' );
		$this->assertFalse( $data['templates'][0]['canDelete'], 'a contributor cannot delete another user\'s template' );
		$this->assertCount( 5, $data['starters'] );
		$this->assertSame( 'starter', $data['starters'][0]['source'] );
		$this->assertArrayHasKey( 'tree', $data['starters'][0] );

		$read = $this->request( 'GET', self::ROUTE . '/' . $second['id'] );
		$this->assertSame( 200, $read->get_status() );
		$this->assertSame( $second['tree'], $read->get_data()['template']['tree'] );

		$page = self::factory()->post->create( array( 'post_type' => 'page' ) );
		$this->assertSame( 404, $this->request( 'GET', self::ROUTE . '/' . $page )->get_status(), 'other post types are not templates' );
		$this->assertSame( 404, $this->request( 'GET', self::ROUTE . '/999999' )->get_status() );
	}

	public function test_permissions(): void {
		$this->as_role( 'editor' );
		$template = $this->create();

		// P5: edit_pages by default: authors and contributors have no library.
		foreach ( array( 'author', 'contributor', 'subscriber' ) as $role ) {
			$this->as_role( $role );
			$this->assertSame( 403, $this->request( 'GET', self::ROUTE )->get_status(), $role );
			$this->assertSame( 403, $this->request( 'GET', self::ROUTE . '/' . $template['id'] )->get_status(), $role );
			$this->assertSame( 403, $this->request( 'POST', self::ROUTE, array( 'title' => 'X', 'tree' => self::section() ) )->get_status(), $role );
			$this->assertSame( 403, $this->request( 'DELETE', self::ROUTE . '/' . $template['id'] )->get_status(), $role );
		}

		$this->as_role( 'subscriber' );
		$this->assertSame( 403, $this->request( 'GET', self::ROUTE )->get_status() );
		$this->assertSame( 403, $this->request( 'GET', self::ROUTE . '/' . $template['id'] )->get_status() );
		$this->assertSame( 403, $this->request( 'POST', self::ROUTE, array( 'title' => 'X', 'tree' => self::section() ) )->get_status() );
		$this->assertSame( 403, $this->request( 'DELETE', self::ROUTE . '/' . $template['id'] )->get_status() );

		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->request( 'GET', self::ROUTE )->get_status() );

		add_filter( 'wee_builder_templates_cap', static fn() => 'edit_posts' );
		$this->as_role( 'author' );
		$this->assertSame( 200, $this->request( 'GET', self::ROUTE )->get_status(), 'opened to authors by the filter' );
		$this->assertSame( 403, $this->request( 'DELETE', self::ROUTE . '/' . $template['id'] )->get_status(), 'another user\'s template' );
		$this->assertNotNull( get_post( $template['id'] ) );
	}

	public function test_capability_filter_and_editor_config(): void {
		$this->assertSame( 'edit_pages', \WeeBuilder\Rest\TemplatesController::capability() );

		$this->as_role( 'editor' );
		$page = self::factory()->post->create( array( 'post_type' => 'page' ) );
		$this->assertTrue( \WeeBuilder\Rest\TemplatesController::can_use() );
		$this->assertSame( array( 'canUse' => true ), \WeeBuilder\Admin\EditorConfig::build( get_post( $page ) )['templates'] );

		$this->as_role( 'author' );
		$this->assertFalse( \WeeBuilder\Rest\TemplatesController::can_use() );
		$this->assertSame( array( 'canUse' => false ), \WeeBuilder\Admin\EditorConfig::build( get_post( $page ) )['templates'] );

		// Stricter: administrators only.
		add_filter( 'wee_builder_templates_cap', static fn() => 'manage_options' );
		$this->as_role( 'editor' );
		$this->assertSame( 403, $this->request( 'GET', self::ROUTE )->get_status() );
		$this->as_role( 'administrator' );
		$this->assertSame( 200, $this->request( 'GET', self::ROUTE )->get_status() );

		// A bad filter value falls back to edit_pages.
		add_filter( 'wee_builder_templates_cap', static fn() => array( 'x' ), 20 );
		$this->assertSame( 'edit_pages', \WeeBuilder\Rest\TemplatesController::capability() );
	}

	public function test_delete(): void {
		$owner    = $this->as_role( 'editor' );
		$template = $this->create();
		$this->assertTrue( $this->request( 'GET', self::ROUTE )->get_data()['templates'][0]['canDelete'] );

		$response = $this->request( 'DELETE', self::ROUTE . '/' . $template['id'] );
		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array( 'deleted' => true, 'id' => $template['id'] ), $response->get_data() );
		$this->assertNull( get_post( $template['id'] ), 'deleted for good (no trash)' );
		$this->assertSame( '', get_post_meta( $template['id'], Document::META_DATA, true ) );
		$this->assertSame( 404, $this->request( 'DELETE', self::ROUTE . '/' . $template['id'] )->get_status() );

		$this->assertGreaterThan( 0, $owner );
		$other = $this->create();
		$this->as_role( 'editor' );
		$this->assertSame( 200, $this->request( 'DELETE', self::ROUTE . '/' . $other['id'] )->get_status(), 'editors delete any template' );

		$page = self::factory()->post->create( array( 'post_type' => 'page' ) );
		$this->assertSame( 404, $this->request( 'DELETE', self::ROUTE . '/' . $page )->get_status() );
		$this->assertNotNull( get_post( $page ) );
	}

	public function test_preview_lists_element_types(): void {
		$tree = array(
			'version' => 1,
			'root'    => array(
				array(
					'type'     => 'container',
					'children' => array(
						array(
							'type'     => 'column',
							'children' => array( array( 'type' => 'heading' ), array( 'type' => 'text' ), array( 'type' => 'heading' ), array( 'type' => 'button' ) ),
						),
					),
				),
			),
		);

		$this->assertSame( array( 'heading', 'text', 'button' ), Library::preview( ( new WeeBuilder\Model\Tree() )->normalize( $tree ) ) );
		$this->assertSame( array( 'container' ), Library::preview( ( new WeeBuilder\Model\Tree() )->normalize( array( 'root' => array( array( 'type' => 'container' ) ) ) ) ) );
	}
}
