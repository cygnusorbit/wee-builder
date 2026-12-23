<?php
/**
 * Model\Tree: structure, ids and limits.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\Tree;

class TreeTest extends WP_UnitTestCase {

	private function tree(): Tree {
		return new Tree();
	}

	private static function doc( array ...$root ): array {
		return array(
			'version' => 1,
			'root'    => $root,
		);
	}

	public function test_garbage_becomes_an_empty_document(): void {
		$empty = array(
			'version' => 1,
			'root'    => array(),
		);

		foreach ( array( null, 5, 'nope', array(), array( 'root' => 'x' ), '{"root":3}' ) as $raw ) {
			$this->assertSame( $empty, $this->tree()->normalize( $raw ) );
		}
	}

	public function test_root_holds_only_containers_and_unknown_types_are_dropped(): void {
		$tree = $this->tree()->normalize(
			self::doc(
				array( 'type' => 'heading' ),
				array(
					'type'     => 'container',
					'children' => array(
						array( 'type' => 'heading' ),
						array( 'type' => 'nope' ),
						'junk',
						array( 'type' => 'container', 'children' => array( array( 'type' => 'text' ) ) ),
					),
				),
				array( 'type' => 'bogus' )
			)
		);

		$this->assertCount( 1, $tree['root'] );
		// P1: container children are columns; strays are wrapped (the junk item ends a run).
		$this->assertSame( array( 'column', 'column' ), array_column( $tree['root'][0]['children'], 'type' ) );
		$this->assertSame( array( 'heading' ), array_column( $tree['root'][0]['children'][0]['children'], 'type' ) );
		$this->assertSame( 'container', $tree['root'][0]['children'][1]['children'][0]['type'] );
		$this->assertSame( 'text', $tree['root'][0]['children'][1]['children'][0]['children'][0]['children'][0]['type'] );
		$this->assertArrayNotHasKey( 'children', $tree['root'][0]['children'][0]['children'][0] );
	}

	public function test_ids_are_kept_when_valid_and_made_unique(): void {
		$tree = $this->tree()->normalize(
			self::doc(
				array(
					'id'       => 'n_0000000a',
					'type'     => 'container',
					'children' => array(
						array( 'id' => 'n_0000000a', 'type' => 'heading' ),
						array( 'id' => '<bad>', 'type' => 'heading' ),
						array( 'type' => 'heading' ),
					),
				)
			)
		);

		$ids = array();
		Tree::walk(
			$tree,
			static function ( array $node ) use ( &$ids ): void {
				$ids[] = $node['id'];
			}
		);

		$this->assertSame( 'n_0000000a', $ids[0] );
		$this->assertCount( 5, array_unique( $ids ) ); // + the wrapper column.
		foreach ( $ids as $id ) {
			$this->assertMatchesRegularExpression( '/^n_[0-9a-f]{8}$/', $id );
		}
		$this->assertSame( 'heading', Tree::find( $tree, $ids[3] )['type'] );
		$this->assertNull( Tree::find( $tree, 'n_ffffffff' ) );
	}

	public function test_depth_is_limited_to_twelve(): void {
		$node = array( 'type' => 'heading' );
		for ( $i = 0; $i < 15; $i++ ) {
			$node = array( 'type' => 'container', 'children' => array( array( 'type' => 'column', 'children' => array( $node ) ) ) );
		}

		$max = 0;
		Tree::walk(
			$this->tree()->normalize( self::doc( $node ) ),
			static function ( array $n, int $depth ) use ( &$max ): void {
				$max = max( $max, $depth );
			}
		);

		$this->assertSame( Tree::MAX_DEPTH, $max );
		$this->assertSame( 14, Tree::MAX_DEPTH );
	}

	public function test_node_count_is_limited(): void {
		$children = array_fill( 0, 2500, array( 'type' => 'spacer' ) );
		$count    = 0;

		Tree::walk(
			$this->tree()->normalize( self::doc( array( 'type' => 'container', 'children' => $children ) ) ),
			static function () use ( &$count ): void {
				++$count;
			}
		);

		$this->assertSame( 2000, $count );
	}

	public function test_fixture_is_already_normalized(): void {
		$basic = json_decode( (string) file_get_contents( __DIR__ . '/../fixtures/documents/basic.json' ), true );

		$this->assertIsArray( $basic );
		$this->assertSame( \WeeBuilderTests\Html::normalize_deep( $basic ), \WeeBuilderTests\Html::normalize_deep( $this->tree()->normalize( $basic ) ) );
		$this->assertSame( \WeeBuilderTests\Html::normalize_deep( $basic ), \WeeBuilderTests\Html::normalize_deep( $this->tree()->normalize( wp_json_encode( $basic ) ) ) );
	}
}
