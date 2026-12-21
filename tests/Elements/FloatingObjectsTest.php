<?php
/**
 * FloatingObjectsTest (patch 352).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class FloatingObjectsTest extends WP_UnitTestCase {

	private static function render( string $type, array $content = array() ): string {
		return ( new Renderer() )->render(
			array(
				'version' => 1,
				'root'    => array(
					array(
						'type'     => 'container',
						'children' => array(
							array(
								'type'     => 'column',
								'children' => array(
									array(
										'id'      => 'n_0000e352',
										'type'    => $type,
										'content' => $content,
									),
								),
							),
						),
					),
				),
			)
		);
	}

	public function test_renders_canvas_with_data(): void {
		$html = self::render( 'floating-objects', array( 'count' => 10, 'shapes' => 'ring', 'speed' => 5, 'repel' => false ) );
		$this->assertStringContainsString( 'data-wee-float', $html );
		$this->assertStringContainsString( '<canvas></canvas>', $html );
		$this->assertStringContainsString( 'data-count="10"', $html );
		$this->assertStringContainsString( 'data-shapes="ring"', $html );
		$this->assertStringContainsString( 'data-repel="0"', $html );
		$this->assertStringContainsString( 'aria-hidden="true"', $html );
		$this->assertStringNotContainsString( 'wee-float--bg', $html );
	}

	public function test_background_flag(): void {
		$html = self::render( 'floating-objects', array( 'asBackground' => true ) );
		$this->assertStringContainsString( 'wee-float--bg', $html );
		$this->assertStringContainsString( 'data-bg="1"', $html );
		$this->assertStringContainsString( 'data-full="0"', $html );
		$this->assertStringContainsString( 'data-full="1"', self::render( 'floating-objects', array( 'asBackground' => true, 'fullWidth' => true ) ) );
		$this->assertStringContainsString( 'data-full="0"', self::render( 'floating-objects', array( 'fullWidth' => true ) ) );
	}

	public function test_only_hex_colours_are_kept_and_defaults_return(): void {
		$html = self::render( 'floating-objects', array( 'colors' => '#fff, red, url(x), #ff8a70;x, #112233' ) );
		$this->assertStringContainsString( 'data-colors="#fff,#112233"', $html );
		$none = self::render( 'floating-objects', array( 'colors' => 'nope' ) );
		$this->assertStringContainsString( 'data-colors="#7fb0ff,', $none );
	}

	public function test_numbers_are_clamped_and_bad_shape_falls_back(): void {
		$html = self::render( 'floating-objects', array( 'count' => 9999, 'minSize' => 100, 'maxSize' => 20, 'speed' => 0, 'height' => 5, 'shapes' => 'evil' ) );
		$this->assertStringContainsString( 'data-count="60"', $html );
		$this->assertStringContainsString( 'data-min="100"', $html );
		$this->assertStringContainsString( 'data-max="100"', $html );
		$this->assertStringContainsString( 'data-speed="1"', $html );
		$this->assertStringContainsString( '--wee-float-h:120px', $html );
		$this->assertStringContainsString( 'data-shapes="mixed"', $html );
	}
}
