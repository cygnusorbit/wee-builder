<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Style\Compiler;

class StyleCompilerTest extends WP_UnitTestCase {

	/**
	 * Fixture directory.
	 */
	private static function fixture_dir(): string {
		return dirname( __FILE__ ) . '/fixtures/style/';
	}

	/**
	 * Every shared fixture, keyed by file name.
	 *
	 * @return array<string,array{0:string,1:mixed,2:string}>
	 */
	public static function fixture_provider(): array {
		$cases = array();
		$files = glob( self::fixture_dir() . '*.json' );

		sort( $files );

		foreach ( $files as $file ) {
			$data = json_decode( file_get_contents( $file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

			$cases[ basename( $file, '.json' ) ] = array( $data['selector'], $data['style'], $data['css'] );
		}

		return $cases;
	}

	/**
	 * Every shared hide() fixture, keyed by file name.
	 *
	 * @return array<string,array{0:string,1:array,2:string}>
	 */
	public static function hide_fixture_provider(): array {
		$cases = array();
		$files = glob( dirname( __FILE__ ) . '/fixtures/style-hide/*.json' );

		sort( $files );

		foreach ( $files as $file ) {
			$data = json_decode( file_get_contents( $file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

			$cases[ basename( $file, '.json' ) ] = array( $data['selector'], $data['devices'], $data['css'] );
		}

		return $cases;
	}

	/**
	 * @dataProvider hide_fixture_provider
	 *
	 * @param string $selector Selector.
	 * @param array  $devices  Devices.
	 * @param string $css      Expected CSS.
	 */
	public function test_hide_fixture( string $selector, array $devices, string $css ): void {
		$this->assertSame( $css, Compiler::hide( $selector, $devices ) );
	}

	/**
	 * @dataProvider fixture_provider
	 *
	 * @param string $selector Selector.
	 * @param mixed  $style    weeStyle value.
	 * @param string $css      Expected CSS.
	 */
	public function test_fixture( string $selector, $style, string $css ): void {
		$this->assertSame( $css, Compiler::compile( $selector, $style ) );
	}

	public function test_required_fixtures_exist(): void {
		$required = array(
			'desktop-only',
			'tablet-media',
			'mobile-media',
			'ordering',
			'unknown-property',
			'injection',
			'partial-no-desktop',
			'empty',
			'spacing-box',
			'invalid-device',
			'numeric-and-type-safety',
			'margin-box-partial',
			'brackets',
			'numeric-ranges',
		);

		foreach ( $required as $name ) {
			$this->assertFileExists( self::fixture_dir() . $name . '.json' );
		}
	}

	public function test_breakpoints(): void {
		$this->assertSame(
			array(
				'tablet' => 1024,
				'mobile' => 767,
			),
			Compiler::BREAKPOINTS
		);
	}

	public function test_css_injection_is_dropped(): void {
		$this->assertSame( '', Compiler::compile( '.x', array( 'desktop' => array( 'color' => 'red;} body{display:none' ) ) ) );
	}

	public function test_non_array_input_returns_empty_string(): void {
		foreach ( array( 'not-an-array', 5, null, true, 1.5 ) as $value ) {
			$this->assertSame( '', Compiler::compile( '.x', $value ) );
		}
	}

	public function test_tablet_media_query(): void {
		$this->assertSame(
			'@media (max-width:1024px){.x{padding:4px}}',
			Compiler::compile( '.x', array( 'tablet' => array( 'padding' => '4px' ) ) )
		);
	}

	public function test_unsafe_selectors_return_empty_string(): void {
		$style = array( 'desktop' => array( 'color' => 'red' ) );

		foreach ( array( '', '   ', '.x{}', '.x;', '.x<y', '.x\\y', '.x/*', ".x\u{A0}y", ".x\n", ".x\t", '.a[', '.a:not(.b', '.a[x="1]', ".a[x='1]" ) as $selector ) {
			$this->assertSame( '', Compiler::compile( $selector, $style ), json_encode( $selector ) );
			$this->assertSame( '', Compiler::hide( $selector, array( 'mobile' ) ), json_encode( $selector ) );
		}
	}

	public function test_hide_devices(): void {
		$this->assertSame( '@media (max-width:767px){.x{display:none}}', Compiler::hide( '.x', array( 'mobile' ) ) );
		$this->assertSame( '@media (min-width:768px) and (max-width:1024px){.x{display:none}}', Compiler::hide( '.x', array( 'tablet' ) ) );
		$this->assertSame( '@media (min-width:1025px){.x{display:none}}', Compiler::hide( '.x', array( 'desktop' ) ) );
	}

	public function test_hide_dedupes_orders_and_ignores_unknown(): void {
		$this->assertSame(
			'@media (min-width:1025px){.x{display:none}}@media (max-width:767px){.x{display:none}}',
			Compiler::hide( '.x', array( 'mobile', 'desktop', 'mobile', 'phone', 5, null ) )
		);
		$this->assertSame( '', Compiler::hide( '.x', array() ) );
		$this->assertSame( '', Compiler::hide( '.x', array( 'Mobile', 'phone' ) ) );
	}
}
