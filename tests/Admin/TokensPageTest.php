<?php
/**
 * The retired Design Tokens screen: no shell tab, and a redirect to Options.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\Shell;
use WeeBuilder\Admin\TokensPage;

class TokensPageTest extends WP_UnitTestCase {

	public function test_screen_is_no_longer_in_the_shell(): void {
		TokensPage::hooks();

		$this->assertArrayNotHasKey( TokensPage::SLUG, Shell::pages() );
	}

	public function test_old_address_points_at_options_colors(): void {
		$this->assertStringContainsString( 'page=weelloow-options', TokensPage::url() );
		$this->assertStringContainsString( 'section=colors', TokensPage::url() );
	}
}
