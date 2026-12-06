<?php
/**
 * The canvas keeps a top gutter at least as tall as the selection toolbar.
 *
 * @package WeeBuilder
 */

class CanvasGutterTest extends WP_UnitTestCase {

	public function test_canvas_body_has_top_gutter_for_toolbar() {
		$css = file_get_contents( dirname( __DIR__ ) . '/assets/canvas.css' );
		$this->assertSame( 1, preg_match( '/body\.wee-canvas-body\s*\{[^}]*padding:\s*(\d+)px\s+0\s+\d+px;/s', $css, $m ) );
		$this->assertGreaterThanOrEqual( 24, (int) $m[1] );
	}
}
