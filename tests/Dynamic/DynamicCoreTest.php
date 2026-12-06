<?php
/**
 * Core support for dynamic bindings: Sanitizer::dynamic, the render-node
 * filter and the editor's tag list.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorConfig;
use WeeBuilder\Model\Sanitizer;
use WeeBuilder\Render\Renderer;

class DynamicCoreTest extends WP_UnitTestCase {

	public function tear_down(): void {
		remove_all_filters( 'wee_builder_render_node' );
		remove_all_filters( 'wee_builder_dynamic_tags' );
		parent::tear_down();
	}

	private static function tree( array $advanced ): array {
		return array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => 'n_dyn00001',
					'type'     => 'container',
					'content'  => array(),
					'children' => array(
						array(
							'id'       => 'n_dyn00002',
							'type'     => 'column',
							'content'  => array( 'width' => '1_1' ),
							'children' => array(
								array( 'id' => 'n_dyn00003', 'type' => 'heading', 'content' => array( 'text' => 'Static', 'level' => '2' ), 'advanced' => $advanced ),
							),
						),
					),
				),
			),
		);
	}

	public function test_dynamic_is_cleaned(): void {
		$out = Sanitizer::dynamic(
			array(
				'text'   => array( 'tag' => 'post_title', 'args' => array( 'format' => 'Y-m-d', 'Bad Key' => 'x', 'n' => 5, 'arr' => array( 1 ) ) ),
				'bad key' => array( 'tag' => 'post_title' ),
				'url'    => array( 'tag' => 'Bad Tag!' ),
				'link'   => 'nope',
			)
		);

		$this->assertSame( array( 'text' ), array_keys( $out ) );
		$this->assertSame( 'post_title', $out['text']['tag'] );
		$this->assertSame( array( 'format' => 'Y-m-d', 'n' => '5' ), $out['text']['args'] );
		$this->assertSame( array(), Sanitizer::dynamic( 'x' ) );
	}

	public function test_dynamic_is_capped(): void {
		$raw = array();
		for ( $i = 0; $i < 20; $i++ ) {
			$raw[ 'f' . $i ] = array( 'tag' => 'post_title' );
		}
		$this->assertCount( 12, Sanitizer::dynamic( $raw ) );
	}

	public function test_advanced_keeps_dynamic_only_when_present(): void {
		$s = new Sanitizer();
		$this->assertArrayNotHasKey( 'dynamic', $s->advanced( array() ) );
		$this->assertSame( 'post_title', $s->advanced( array( 'dynamic' => array( 'text' => array( 'tag' => 'post_title' ) ) ) )['dynamic']['text']['tag'] );
	}

	public function test_the_filter_can_replace_bound_content(): void {
		add_filter(
			'wee_builder_render_node',
			function ( $node ) {
				$node['content']['text'] = 'Bound!';
				return $node;
			}
		);

		$html = ( new Renderer() )->render( self::tree( array( 'dynamic' => array( 'text' => array( 'tag' => 'post_title' ) ) ) ) );
		$this->assertStringContainsString( 'Bound!', $html );
		$this->assertStringNotContainsString( 'Static', $html );
	}

	public function test_nodes_without_bindings_never_reach_the_filter(): void {
		$called = 0;
		add_filter(
			'wee_builder_render_node',
			function ( $node ) use ( &$called ) {
				++$called;
				return $node;
			}
		);

		$html = ( new Renderer() )->render( self::tree( array() ) );
		$this->assertSame( 0, $called );
		$this->assertStringContainsString( 'Static', $html );
	}

	public function test_a_filter_returning_junk_is_ignored(): void {
		add_filter( 'wee_builder_render_node', '__return_null' );
		$html = ( new Renderer() )->render( self::tree( array( 'dynamic' => array( 'text' => array( 'tag' => 'x' ) ) ) ) );
		$this->assertStringContainsString( 'Static', $html );
	}

	public function test_editor_tag_list_is_cleaned(): void {
		$this->assertSame( array(), EditorConfig::dynamic_tags() );

		add_filter(
			'wee_builder_dynamic_tags',
			fn() => array(
				array( 'slug' => 'post_title', 'label' => 'Post title', 'group' => 'Post', 'returns' => 'text' ),
				array( 'slug' => 'custom_field', 'label' => 'Custom field', 'returns' => 'weird', 'args' => array( array( 'key' => 'key', 'label' => 'Field' ), array( 'key' => 'Bad', 'label' => 'x' ) ) ),
				array( 'slug' => 'Bad Slug', 'label' => 'x' ),
				'junk',
			)
		);

		$tags = EditorConfig::dynamic_tags();
		$this->assertCount( 2, $tags );
		$this->assertSame( 'text', $tags[1]['returns'] );
		$this->assertCount( 1, $tags[1]['args'] );
	}
}
