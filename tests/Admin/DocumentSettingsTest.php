<?php
/**
 * Add-on settings of a document: the filter contract, cleaning, and the REST save.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\DocumentSettings;
use WeeBuilder\Admin\EditorConfig;

class DocumentSettingsTest extends WP_UnitTestCase {

	private int $page;

	public function set_up(): void {
		parent::set_up();
		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->page = self::factory()->post->create( array( 'post_type' => 'page' ) );
	}

	public function tear_down(): void {
		global $wp_rest_server;
		$wp_rest_server = null;
		remove_all_filters( 'wee_builder_document_settings' );
		remove_all_actions( 'wee_builder_save_document_settings' );
		parent::tear_down();
	}

	private function offer(): void {
		add_filter(
			'wee_builder_document_settings',
			fn( $s, $post ) => array(
				'title'  => 'Display',
				'fields' => array(
					array( 'key' => 'priority', 'label' => 'Priority', 'type' => 'number', 'min' => 0, 'max' => 99 ),
					array( 'key' => 'kind', 'label' => 'Kind', 'type' => 'select', 'options' => array( 'a' => 'A', 'b' => 'B' ) ),
					array( 'key' => 'rules', 'label' => 'Rules', 'type' => 'widget', 'widget' => 'wee-pro-conditions' ),
					array( 'key' => 'bad key', 'type' => 'text' ),
					array( 'key' => 'x', 'type' => 'nope' ),
					array( 'key' => 'w', 'type' => 'widget', 'widget' => 'Bad Widget' ),
				),
				'values' => array( 'priority' => 5 ),
			),
			10,
			2
		);
	}

	public function test_nothing_offered_means_empty(): void {
		$this->assertSame( array(), DocumentSettings::for_post( get_post( $this->page ) ) );
		$this->assertSame( array(), EditorConfig::build( get_post( $this->page ) )['documentSettings'] );
	}

	public function test_fields_are_cleaned(): void {
		$this->offer();
		$s = DocumentSettings::for_post( get_post( $this->page ) );

		$this->assertSame( 'Display', $s['title'] );
		$this->assertSame( array( 'priority', 'kind', 'rules' ), array_column( $s['fields'], 'key' ) );
		$this->assertSame( array( array( 'value' => 'a', 'label' => 'A' ), array( 'value' => 'b', 'label' => 'B' ) ), $s['fields'][1]['options'] );
		$this->assertSame( 99, $s['fields'][0]['max'] );
		$this->assertSame( 'wee-pro-conditions', $s['fields'][2]['widget'] );
		$this->assertSame( 5, $s['values']->priority );
	}

	public function test_rest_save_runs_the_action_and_returns_settings(): void {
		$this->offer();
		$got = null;
		add_action(
			'wee_builder_save_document_settings',
			function ( $id, $values ) use ( &$got ) {
				$got = array( $id, $values );
			},
			10,
			2
		);

		$request = new WP_REST_Request( 'POST', '/wee-builder/v1/document-settings/' . $this->page );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( (string) wp_json_encode( array( 'values' => array( 'priority' => 7 ) ) ) );
		$response = rest_get_server()->dispatch( $request );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array( $this->page, array( 'priority' => 7 ) ), $got );
		$this->assertSame( 'Display', $response->get_data()['settings']['title'] );
	}

	public function test_rest_save_needs_edit_permission(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$request = new WP_REST_Request( 'POST', '/wee-builder/v1/document-settings/' . $this->page );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( (string) wp_json_encode( array( 'values' => array() ) ) );

		$this->assertContains( rest_get_server()->dispatch( $request )->get_status(), array( 401, 403 ) );
	}
}
