<?php
/**
 * Style\ColumnCss: shared fixture (the JS mirror reads the same file), the
 * documented formula, and exact width sums with rational arithmetic.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\LayoutPresets;
use WeeBuilder\Style\ColumnCss;

class ColumnCssTest extends WP_UnitTestCase {

	/**
	 * @return array<string,array{0:array<string,mixed>}>
	 */
	public static function fixture_cases(): array {
		$data = json_decode( (string) file_get_contents( __DIR__ . '/fixtures/layout/column-css.json' ), true );
		$out  = array();

		foreach ( $data['cases'] as $case ) {
			$out[ $case['name'] ] = array( $case );
		}

		return $out;
	}

	/**
	 * @dataProvider fixture_cases
	 */
	public function test_fixture_case( array $case ): void {
		$this->assertSame( $case['css'], ColumnCss::css( $case['selector'], $case['spec'] ) );
	}

	public function test_fixture_is_large_enough(): void {
		$this->assertGreaterThanOrEqual( 50, count( self::fixture_cases() ) );
	}

	public function test_formula(): void {
		$this->assertSame( 'calc(100% * 1 / 3 - 20px * 2 / 3)', ColumnCss::basis( '1_3', 20 ) );
		$this->assertSame( 'calc(100% * 2 / 3 - 20px * 1 / 3)', ColumnCss::basis( '2_3', 20 ) );
		$this->assertSame( 'calc(100% * 1 / 2)', ColumnCss::basis( '1_2', 0 ) );
		$this->assertSame( '100%', ColumnCss::basis( '1_1', 20 ) );
		$this->assertSame(
			'.c{flex:0 0 calc(100% * 1 / 4 - 20px * 3 / 4)}@media (max-width:1024px){.c{flex:0 0 calc(100% * 1 / 2 - 20px * 1 / 2)}}@media (max-width:767px){.c{flex:0 0 100%}}',
			ColumnCss::css( '.c', array( 'width' => '1_4', 'widthTablet' => '1_2' ) )
		);
		$this->assertSame( '.c{column-gap:20px;row-gap:20px}', ColumnCss::css( '.c', array( 'type' => 'container' ) ) );
	}

	public function test_every_preset_row_adds_up_to_exactly_the_container_width(): void {
		foreach ( LayoutPresets::all() as $preset ) {
			foreach ( array( 0, 20, 37, 120 ) as $gap ) {
				foreach ( array( 1140, 1000, 333 ) as $width ) {
					// Sum in 1/d units with integers only: basis_i * D = W * n_i * D / d_i - gap * (d_i - n_i) * D / d_i.
					$lcm = 60;
					$sum = $gap * ( count( $preset['columns'] ) - 1 ) * $lcm;

					foreach ( $preset['columns'] as $fraction ) {
						$this->assertMatchesRegularExpression( '/^(?:100%|calc\(100% \* \d+ \/ \d+(?: - \d+px \* \d+ \/ \d+)?\))$/', ColumnCss::basis( $fraction, $gap ) );
						list( $n, $d ) = array_map( 'intval', explode( '_', $fraction ) );
						$sum          += intdiv( $width * $n * $lcm, $d ) - intdiv( $gap * ( $d - $n ) * $lcm, $d );
					}

					$this->assertSame( $width * $lcm, $sum, $preset['key'] . " gap $gap width $width" );
				}
			}
		}
	}

	public function test_output_is_safe_for_hostile_input(): void {
		$css = ColumnCss::css( '.a', array( 'width' => '</style>', 'widthTablet' => '"', 'gap' => '1;}', 'spacing' => array() ) );

		$this->assertSame( '.a{flex:0 0 100%}', $css );
		$this->assertSame( '', ColumnCss::css( '.a{}', array() ) );
		$this->assertSame( '', ColumnCss::css( '.a', 'x' ) );
	}
}
