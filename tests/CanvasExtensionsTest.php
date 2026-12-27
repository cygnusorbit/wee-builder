<?php
/**
 * P3 canvas script extensions are printed after the core canvas script.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Canvas\CanvasPage;

class CanvasExtensionsTest extends WP_UnitTestCase {

	public function tear_down(): void {
		// Printed queues would leak into later tests.
		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
		parent::tear_down();
	}

	public function test_extensions_load_after_the_core_script(): void {
		CanvasPage::prepare();
		$html = CanvasPage::document();

		$core = strpos( $html, 'assets/canvas.js' );
		$this->assertNotFalse( $core );
		foreach ( CanvasPage::EXTENSIONS as $handle => $file ) {
			$this->assertFileExists( WEE_BUILDER_PATH . $file );
			$at = strpos( $html, $file );
			$this->assertNotFalse( $at, $file );
			$this->assertGreaterThan( $core, $at, $file );
			$this->assertTrue( wp_script_is( $handle, 'done' ), $handle );
		}
	}

	public function test_tabs_accordion_and_nav_menu_scripts_run_in_the_canvas(): void {
		CanvasPage::prepare();
		$html = CanvasPage::document();

		foreach ( CanvasPage::ELEMENT_SCRIPTS as $handle ) {
			$this->assertTrue( wp_script_is( $handle, 'done' ), $handle );
		}

		$this->assertStringContainsString( 'assets/tabs.js', $html );
		$this->assertStringContainsString( 'assets/accordion.js', $html );
		$this->assertStringContainsString( 'assets/nav-menu.js', $html );
		$this->assertStringContainsString( 'assets/counter.js', $html ); // wee-patch-1431: loaded since 1301.
	}
}
