<?php
/**
 * Model\Tree hierarchy (Avada): root -> container -> column -> element or
 * nested container. Stray container children are wrapped (lossless), other
 * violations are dropped, limits still hold.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Tree;

class TreeHierarchyTest extends WP_UnitTestCase {

	private static function doc( array ...$root ): array {
		return array(
			'version' => 1,
			'root'    => $root,
		);
	}

	private static function count_nodes( array $tree ): int {
		$count = 0;
		Tree::walk(
			$tree,
			static function () use ( &$count ): void {
				++$count;
			}
		);

		return $count;
	}

	public function test_container_takes_columns_and_column_takes_elements(): void {
		$registry = Registry::instance();

		$this->assertSame( array( 'column' ), $registry->get( 'container' )->allowed_children() );
		$this->assertSame( 'column', $registry->get( 'container' )->child_wrapper() );
		$this->assertSame( array( Element::ANY ), $registry->get( 'column' )->allowed_children() );
	}

	public function test_root_holds_only_containers_and_empty_containers_are_allowed(): void {
		$tree = ( new Tree() )->normalize( self::doc( array( 'type' => 'column' ), array( 'type' => 'heading' ), array( 'type' => 'container' ) ) );

		$this->assertSame( array( 'container' ), array_column( $tree['root'], 'type' ) );
		$this->assertSame( array(), $tree['root'][0]['children'] );
	}

	public function test_column_children(): void {
		$tree = ( new Tree() )->normalize(
			self::doc(
				array(
					'type'     => 'container',
					'children' => array(
						array(
							'type'     => 'column',
							'children' => array(
								array( 'type' => 'heading' ),
								array( 'type' => 'column', 'children' => array( array( 'type' => 'text' ) ) ),
								array( 'type' => 'container', 'children' => array( array( 'type' => 'column' ) ) ),
								array( 'type' => 'nope' ),
							),
						),
					),
				)
			)
		);

		$column = $tree['root'][0]['children'][0];

		$this->assertSame( array( 'heading', 'container' ), array_column( $column['children'], 'type' ) );
		$this->assertSame( 'column', $column['children'][1]['children'][0]['type'] );
	}

	public function test_stray_container_children_are_wrapped_in_columns(): void {
		$tree = ( new Tree() )->normalize(
			self::doc(
				array(
					'id'       => 'n_000000d1',
					'type'     => 'container',
					'children' => array(
						array( 'id' => 'n_000000d2', 'type' => 'heading' ),
						array( 'id' => 'n_000000d3', 'type' => 'text' ),
						array( 'id' => 'n_000000d4', 'type' => 'column', 'content' => array( 'width' => '1_2' ) ),
						array( 'type' => 'nope' ),
						array( 'id' => 'n_000000d5', 'type' => 'button' ),
					),
				)
			)
		);

		$columns = $tree['root'][0]['children'];

		$this->assertSame( array( 'column', 'column', 'column' ), array_column( $columns, 'type' ) );
		$this->assertSame( array( 'n_000000d2', 'n_000000d3' ), array_column( $columns[0]['children'], 'id' ) );
		$this->assertSame( 'n_000000d4', $columns[1]['id'] );
		$this->assertSame( array( 'n_000000d5' ), array_column( $columns[2]['children'], 'id' ) );
		$this->assertSame( '1_1', $columns[0]['content']['width'] );
		$this->assertMatchesRegularExpression( Tree::ID_PATTERN, $columns[0]['id'] );
		$this->assertSame( $tree, ( new Tree() )->normalize( $tree ), 'normalizing again changes nothing' );
	}

	public function test_p0_document_migrates_without_losing_nodes(): void {
		$p0 = self::doc(
			array(
				'id'       => 'n_1a2b3c4d',
				'type'     => 'container',
				'children' => array(
					array( 'id' => 'n_00000001', 'type' => 'heading' ),
					array(
						'id'       => 'n_00000004',
						'type'     => 'container',
						'children' => array( array( 'id' => 'n_00000005', 'type' => 'image' ), array( 'id' => 'n_00000006', 'type' => 'icon' ) ),
					),
					array( 'id' => 'n_00000008', 'type' => 'divider' ),
				),
			)
		);

		$tree = ( new Tree() )->normalize( $p0 );
		$ids  = array();
		Tree::walk(
			$tree,
			static function ( array $node ) use ( &$ids ): void {
				if ( 'column' !== $node['type'] ) {
					$ids[] = $node['id'];
				}
			}
		);

		$this->assertSame( array( 'n_1a2b3c4d', 'n_00000001', 'n_00000004', 'n_00000005', 'n_00000006', 'n_00000008' ), $ids );
		$this->assertCount( 1, $tree['root'][0]['children'] );
		$this->assertSame( 'column', Tree::find( $tree, 'n_00000004' )['children'][0]['type'] );
	}

	public function test_limits_hold_with_columns(): void {
		$node = array( 'type' => 'heading' );
		for ( $i = 0; $i < 10; $i++ ) {
			$node = array( 'type' => 'container', 'children' => array( array( 'type' => 'column', 'children' => array( $node ) ) ) );
		}

		$max = 0;
		Tree::walk(
			( new Tree() )->normalize( self::doc( $node ) ),
			static function ( array $n, int $depth ) use ( &$max ): void {
				$max = max( $max, $depth );
			}
		);
		$this->assertSame( Tree::MAX_DEPTH, $max );

		$tree = ( new Tree() )->normalize( self::doc( array( 'type' => 'container', 'children' => array_fill( 0, 2500, array( 'type' => 'spacer' ) ) ) ) );
		$this->assertSame( Tree::MAX_NODES, self::count_nodes( $tree ) );
		$this->assertCount( 1, $tree['root'][0]['children'] );
	}

	public function test_no_empty_wrapper_when_the_limit_leaves_one_slot(): void {
		$tree = ( new Tree() )->normalize(
			self::doc(
				array(
					'type'     => 'container',
					'children' => array(
						array( 'type' => 'column', 'children' => array_fill( 0, 1997, array( 'type' => 'spacer' ) ) ),
						array( 'type' => 'heading' ),
					),
				)
			)
		);

		$this->assertSame( 1999, self::count_nodes( $tree ) );
		$this->assertCount( 1, $tree['root'][0]['children'] );
	}

	public function test_fixtures_are_normalized(): void {
		foreach ( array( 'basic', 'nested', 'columns-1-3x3' ) as $name ) {
			$doc = json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/documents/' . $name . '.json' ), true );

			$this->assertIsArray( $doc, $name );
			$this->assertSame( \WeeBuilderTests\Html::normalize_deep( $doc ), \WeeBuilderTests\Html::normalize_deep( ( new Tree() )->normalize( $doc ) ), $name );
		}
	}
}
