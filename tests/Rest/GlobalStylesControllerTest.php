<?php
/**
 * Rest\GlobalStylesController: GET/POST /wee-builder/v1/global-styles.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Style\GlobalStyles;

class GlobalStylesControllerTest extends WP_UnitTestCase {

	private const ROUTE = '/wee-builder/v1/global-styles';

	public function set_up(): void {
		parent::set_up();

		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );
	}

	public function tear_down(): void {
		global $wp_rest_server;
		$wp_rest_server = null;
		delete_option( GlobalStyles::OPTION );
		delete_option( GlobalStyles::OPTION_PREVIOUS );
		parent::tear_down();
	}

	private function as_role( string $role ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => $role ) ) );
	}

	private function post( string $body ): WP_REST_Response {
		$request = new WP_REST_Request( 'POST', self::ROUTE );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( $body );

		return rest_get_server()->dispatch( $request );
	}

	public function test_get_returns_data_theme_and_defaults(): void {
		$this->as_role( 'administrator' );

		$response = rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE ) );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array( 'data', 'theme', 'managed', 'managedLabels', 'defaults', 'hasPrevious', 'hasNext' ), array_keys( $response->get_data() ) );
		$this->assertFalse( $response->get_data()['hasPrevious'] );
		$this->assertSame( GlobalStyles::defaults(), $response->get_data()['data'] );
	}

	public function test_post_sanitizes_and_saves(): void {
		$this->as_role( 'administrator' );

		$colors = array();
		for ( $i = 0; $i < 60; $i++ ) {
			$colors[] = array( 'slug' => 'c' . $i, 'name' => 'C' . $i, 'value' => '#000' );
		}
		$colors[] = array( 'slug' => 'bad slug', 'value' => '#fff' );

		$response = $this->post(
			wp_json_encode(
				array(
					'data' => array(
						'colors'          => array_merge( array( array( 'slug' => 'evil', 'name' => '<script>x</script>', 'value' => 'red;}body{' ) ), $colors ),
						'fonts'           => array( array( 'slug' => 'f', 'stack' => 'Inter, </style>, serif' ) ),
						'sizes'           => array( array( 'slug' => 's', 'value' => 'expression(alert(1))' ) ),
						'showThemeColors' => false,
					),
				)
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$data = $response->get_data()['data'];
		$this->assertTrue( $response->get_data()['saved'] );
		$this->assertCount( GlobalStyles::MAX_ITEMS, $data['colors'] );
		$this->assertSame( 'c0', $data['colors'][0]['slug'] );
		$this->assertSame( 'Inter, serif', $data['fonts'][0]['stack'] );
		$this->assertSame( array(), $data['sizes'] );
		$this->assertFalse( $data['showThemeColors'] );
		$this->assertSame( $data, GlobalStyles::get() );
	}

	private function revert(): WP_REST_Response {
		return rest_get_server()->dispatch( new WP_REST_Request( 'POST', self::ROUTE . '/revert' ) );
	}

	private static function brand( string $value ): string {
		return (string) wp_json_encode( array( 'data' => array( 'colors' => array( array( 'slug' => 'brand', 'name' => 'Brand', 'value' => $value ) ) ) ) );
	}

	private function redo(): WP_REST_Response {
		return rest_get_server()->dispatch( new WP_REST_Request( 'POST', self::ROUTE . '/redo' ) );
	}

	private static function first_colour( WP_REST_Response $response ): string {
		return (string) $response->get_data()['data']['colors'][0]['value'];
	}

	public function test_undo_and_redo_several_saves(): void {
		$this->as_role( 'administrator' );

		// Nothing saved yet: nothing to undo or redo.
		$this->assertSame( 409, $this->revert()->get_status() );
		$this->assertSame( 409, $this->redo()->get_status() );

		$first = $this->post( self::brand( '#111111' ) );
		$this->assertFalse( $first->get_data()['hasPrevious'], 'the first save has nothing before it' );
		$this->post( self::brand( '#222222' ) );
		$third = $this->post( self::brand( '#333333' ) );
		$this->assertTrue( $third->get_data()['hasPrevious'] );
		$this->assertFalse( $third->get_data()['hasNext'] );

		// Saving the same tokens again adds no step.
		$this->post( self::brand( '#333333' ) );
		$this->assertSame( 2, GlobalStyles::previous_count() );

		$undo = $this->revert();
		$this->assertSame( 200, $undo->get_status() );
		$this->assertTrue( $undo->get_data()['reverted'] );
		$this->assertSame( '#222222', self::first_colour( $undo ) );
		$this->assertTrue( $undo->get_data()['hasPrevious'] );
		$this->assertTrue( $undo->get_data()['hasNext'] );

		$undo = $this->revert();
		$this->assertSame( '#111111', self::first_colour( $undo ) );
		$this->assertSame( '#111111', GlobalStyles::get()['colors'][0]['value'] );
		$this->assertFalse( $undo->get_data()['hasPrevious'] );
		$this->assertSame( 409, $this->revert()->get_status() );

		$redo = $this->redo();
		$this->assertSame( 200, $redo->get_status() );
		$this->assertTrue( $redo->get_data()['redone'] );
		$this->assertSame( '#222222', self::first_colour( $redo ) );
		$this->assertTrue( $redo->get_data()['hasPrevious'] );
		$this->assertSame( '#333333', self::first_colour( $this->redo() ) );
		$this->assertSame( 409, $this->redo()->get_status() );

		// A new save clears what could be redone.
		$this->revert();
		$after = $this->post( self::brand( '#444444' ) );
		$this->assertFalse( $after->get_data()['hasNext'] );
		$this->assertSame( 409, $this->redo()->get_status() );

		$get = rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE ) );
		$this->assertTrue( $get->get_data()['hasPrevious'] );
	}

	public function test_history_is_limited_and_an_old_single_value_still_works(): void {
		$this->as_role( 'administrator' );

		for ( $i = 0; $i < GlobalStyles::HISTORY_LIMIT + 4; $i++ ) {
			$this->post( self::brand( sprintf( '#%06d', $i + 1 ) ) );
		}
		$this->assertSame( GlobalStyles::HISTORY_LIMIT, GlobalStyles::previous_count() );

		// Older installs stored one value (not a list) in the option.
		update_option( GlobalStyles::OPTION_PREVIOUS, array( 'colors' => array( array( 'slug' => 'brand', 'name' => 'Brand', 'value' => '#abcdef' ) ) ), false );
		delete_option( GlobalStyles::OPTION_NEXT );
		$this->assertSame( 1, GlobalStyles::previous_count() );
		$this->assertSame( '#abcdef', self::first_colour( $this->revert() ) );
		$this->assertFalse( GlobalStyles::has_previous() );
	}

	public function test_redo_needs_edit_theme_options(): void {
		$this->as_role( 'administrator' );
		$this->post( self::brand( '#111111' ) );
		$this->post( self::brand( '#222222' ) );
		$this->revert();

		$this->as_role( 'editor' );
		$this->assertSame( 403, $this->redo()->get_status() );
		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->redo()->get_status() );
	}

	public function test_undo_needs_edit_theme_options(): void {
		$this->as_role( 'administrator' );
		$this->post( self::brand( '#111111' ) );
		$this->post( self::brand( '#222222' ) );

		$this->as_role( 'editor' );
		$this->assertSame( 403, $this->revert()->get_status() );
		$this->assertSame( '#222222', GlobalStyles::get()['colors'][0]['value'] );
		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->revert()->get_status() );
	}

	public function test_permissions(): void {
		$this->as_role( 'editor' );
		$this->assertSame( 403, rest_get_server()->dispatch( new WP_REST_Request( 'GET', self::ROUTE ) )->get_status() );
		$this->assertSame( 403, $this->post( '{"data":{"colors":[]}}' )->get_status() );
		$this->assertFalse( get_option( GlobalStyles::OPTION ) );

		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->post( '{"data":{"colors":[]}}' )->get_status() );
	}

	public function test_bad_bodies(): void {
		$this->as_role( 'administrator' );

		$this->assertSame( 400, $this->post( '{"colors":[]}' )->get_status() );
		$this->assertSame( 400, $this->post( '{"data":"x"}' )->get_status() );
		$this->assertSame( 413, $this->post( '{"data":{},"pad":"' . str_repeat( 'a', 300000 ) . '"}' )->get_status() );
		$this->assertFalse( get_option( GlobalStyles::OPTION ) );
	}

	public function test_render_route_uses_a_sanitized_draft(): void {
		$this->as_role( 'administrator' );
		$page    = self::factory()->post->create( array( 'post_type' => 'page' ) );
		$request = new WP_REST_Request( 'POST', '/wee-builder/v1/render' );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body(
			wp_json_encode(
				array(
					'post_id'       => $page,
					'tree'          => array( 'root' => array() ),
					'global_styles' => array( 'colors' => array( array( 'slug' => 'brand', 'value' => '#ff0000' ), array( 'slug' => 'x', 'value' => '</style>' ) ) ),
				)
			)
		);

		$css = rest_get_server()->dispatch( $request )->get_data()['css'];

		$this->assertSame( ':root{--wee-color-brand:#ff0000}', $css );
		$this->assertFalse( get_option( GlobalStyles::OPTION ), 'a draft is never stored' );
	}
}
