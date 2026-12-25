<?php
/**
 * The menu with and without the WeellooW theme.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\Shell;

class ShellThemeTest extends WP_UnitTestCase {

	public function test_with_the_theme(): void {
		add_filter( 'template', static fn() => 'weelloow' );

		$this->assertSame( 'WeellooW', Shell::brand()['name'] );
		$this->assertArrayHasKey( 'weelloow-options', Shell::layout()['top'][0]['items'] );
	}

	public function test_with_another_theme(): void {
		add_filter( 'template', static fn() => 'other-theme' );

		$this->assertSame( 'Wee Builder', Shell::brand()['name'] );
		$this->assertSame( array( 'weelloow-extras' ), array_keys( Shell::layout()['top'][0]['items'] ) );
	}
}
