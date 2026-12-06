<?php
/**
 * Hierarchy parity with the editor: tests/fixtures/model/hierarchy-cases.json
 * is read here and by src/editor/model/hierarchy.test.js (Jest). Its
 * "elements" must match the registry, and every case must agree with what
 * Model\Tree keeps as a DIRECT child of the parent.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Tree;

class HierarchyParityTest extends WP_UnitTestCase {

	private const PARENT_ID = 'n_0000aa01';
	private const CHILD_ID  = 'n_0000aa02';

	private static function fixture(): array {
		$json = file_get_contents( dirname( __DIR__ ) . '/fixtures/model/hierarchy-cases.json' );

		return json_decode( (string) $json, true );
	}

	public function test_fixture_elements_match_the_registry(): void {
		$fixture  = self::fixture();
		$registry = Registry::instance();
		$types    = $registry->types();
		$expected = array_keys( $fixture['elements'] );

		sort( $types );
		sort( $expected );
		$this->assertSame( $expected, $types );

		foreach ( $fixture['elements'] as $type => $rules ) {
			$element = $registry->get( $type );
			$this->assertNotNull( $element, $type );

			$allowed = $element->allowed_children();
			$this->assertSame( $rules['allowedChildren'], $allowed, $type . ' allowedChildren' );
			$this->assertSame( $rules['explicitParentOnly'], $element->explicit_parent_only(), $type . ' explicitParentOnly' );
			$this->assertSame( $rules['childWrapper'], $element->child_wrapper(), $type . ' childWrapper' );
		}

		$this->assertSame( '*', Element::ANY );
	}

	public function test_fixture_has_cases(): void {
		$this->assertGreaterThan( 100, count( self::fixture()['cases'] ) );
	}

	/**
	 * A document where the parent (with the child inside) sits in a valid
	 * position, so only the parent -> child step is under test.
	 */
	private static function document( string $parent, string $child ): array {
		$child_node = array(
			'id'   => self::CHILD_ID,
			'type' => $child,
		);

		if ( 'root' === $parent ) {
			return array(
				'version' => 1,
				'root'    => array( $child_node ),
			);
		}

		$parent_node = array(
			'id'       => self::PARENT_ID,
			'type'     => $parent,
			'children' => array( $child_node ),
		);

		if ( 'container' === $parent ) {
			$root = $parent_node;
		} elseif ( 'column' === $parent ) {
			$root = array(
				'type'     => 'container',
				'children' => array( $parent_node ),
			);
		} else {
			$root = array(
				'type'     => 'container',
				'children' => array(
					array(
						'type'     => 'column',
						'children' => array( $parent_node ),
					),
				),
			);
		}

		return array(
			'version' => 1,
			'root'    => array( $root ),
		);
	}

	private static function kept_directly( array $tree, string $parent ): bool {
		if ( 'root' === $parent ) {
			$list = $tree['root'];
		} else {
			$node = Tree::find( $tree, self::PARENT_ID );
			$list = ( null !== $node && isset( $node['children'] ) ) ? $node['children'] : array();
		}

		return in_array( self::CHILD_ID, array_column( $list, 'id' ), true );
	}

	public function test_every_case_matches_model_tree(): void {
		$tree_model = new Tree();

		foreach ( self::fixture()['cases'] as $case ) {
			$tree = $tree_model->normalize( self::document( $case['parent'], $case['child'] ) );

			$this->assertSame(
				$case['allowed'],
				self::kept_directly( $tree, $case['parent'] ),
				$case['parent'] . ' -> ' . $case['child']
			);
		}
	}
}
