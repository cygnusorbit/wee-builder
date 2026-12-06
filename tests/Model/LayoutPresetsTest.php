<?php
/**
 * Model\LayoutPresets: the PHP list equals tests/fixtures/layout/presets.json
 * (the JS twin checks the same file), fractions add up to exactly 1, build().
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\LayoutPresets;
use WeeBuilder\Model\Tree;
use WeeBuilder\Style\ColumnCss;

class LayoutPresetsTest extends WP_UnitTestCase {

	private static function fixture(): array {
		return json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/layout/presets.json' ), true );
	}

	public function test_presets_match_the_shared_fixture(): void {
		$this->assertSame( self::fixture()['presets'], LayoutPresets::all() );
		$this->assertSame( self::fixture()['widths'], ColumnCss::WIDTHS );
		$this->assertCount( 10, LayoutPresets::all() );
	}

	public function test_fractions_add_up_to_exactly_one(): void {
		foreach ( LayoutPresets::all() as $preset ) {
			$num = 0;
			$den = 1;

			foreach ( $preset['columns'] as $fraction ) {
				$this->assertContains( $fraction, ColumnCss::WIDTHS );
				list( $n, $d ) = array_map( 'intval', explode( '_', $fraction ) );
				$num           = $num * $d + $n * $den;
				$den          *= $d;
				$g             = self::gcd( $num, $den );
				$num           = intdiv( $num, $g );
				$den           = intdiv( $den, $g );
			}

			$this->assertSame( array( 1, 1 ), array( $num, $den ), $preset['key'] );
		}
	}

	public function test_build(): void {
		$i        = 0;
		$advanced = array( 'hideOn' => array(), 'cssId' => '', 'cssClass' => '' );
		$node     = LayoutPresets::build(
			'2_3-1_3',
			static function () use ( &$i ): string {
				return sprintf( 'n_%08d', ++$i );
			}
		);

		$this->assertSame(
			array(
				'id'       => 'n_00000001',
				'type'     => 'container',
				'content'  => array(),
				'style'    => array(),
				'advanced' => $advanced,
				'children' => array(
					array( 'id' => 'n_00000002', 'type' => 'column', 'content' => array( 'width' => '2_3' ), 'style' => array(), 'advanced' => $advanced, 'children' => array() ),
					array( 'id' => 'n_00000003', 'type' => 'column', 'content' => array( 'width' => '1_3' ), 'style' => array(), 'advanced' => $advanced, 'children' => array() ),
				),
			),
			$node
		);
		$this->assertSame( array(), LayoutPresets::build( 'nope' ) );
	}

	public function test_random_ids_survive_normalization(): void {
		$node = LayoutPresets::build( '1_5-1_5-1_5-1_5-1_5' );
		$ids  = array_merge( array( $node['id'] ), array_column( $node['children'], 'id' ) );

		foreach ( $ids as $id ) {
			$this->assertMatchesRegularExpression( Tree::ID_PATTERN, $id );
		}
		$this->assertCount( 6, array_unique( $ids ) );

		$tree = ( new Tree() )->normalize( array( 'version' => 1, 'root' => array( $node ) ) );

		$this->assertSame( array_column( $node['children'], 'id' ), array_column( $tree['root'][0]['children'], 'id' ) );
		$this->assertSame( '1_5', $tree['root'][0]['children'][4]['content']['width'] );
		$this->assertSame( 20, $tree['root'][0]['content']['columnGap'] );
	}

	private static function gcd( int $a, int $b ): int {
		while ( 0 !== $b ) {
			list( $a, $b ) = array( $b, $a % $b );
		}

		return $a;
	}
}
