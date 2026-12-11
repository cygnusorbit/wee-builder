<?php
/**
 * The Design Tokens screen: form -> tokens, and the shell registration.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\Shell;
use WeeBuilder\Admin\TokensPage;
use WeeBuilder\Style\GlobalStyles;

class TokensPageTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		delete_option( GlobalStyles::OPTION );
		TokensPage::hooks();
	}

	public function test_screen_is_registered_in_the_shell(): void {
		$pages = Shell::pages();

		$this->assertArrayHasKey( TokensPage::SLUG, $pages );
		$this->assertSame( 'manage_options', $pages[ TokensPage::SLUG ]['capability'] );
	}

	public function test_form_becomes_clean_tokens(): void {
		$tokens = GlobalStyles::sanitize(
			TokensPage::from_form(
				array(
					'colors' => array(
						array( 'slug' => 'primary', 'name' => 'Brand', 'value' => '#2d81ff', 'has_dark' => '1', 'dark' => '#74aaff' ),
						array( 'slug' => 'muted', 'name' => 'Muted', 'value' => '#667', 'has_dark' => '0', 'dark' => '#999' ),
						array( 'slug' => '', 'name' => 'Warm Accent', 'value' => '#ff8800', 'has_dark' => '0', 'dark' => '' ),
						array( 'slug' => '', 'name' => 'Empty', 'value' => '' ),
						'junk',
					),
					'fonts'  => array( array( 'slug' => 'body', 'name' => 'Body', 'stack' => 'Inter, sans-serif' ) ),
					'sizes'  => array( array( 'slug' => '', 'name' => 'Big', 'value' => '2rem' ) ),
				)
			)
		);

		$this->assertSame( array( 'primary', 'muted', 'warm-accent' ), array_column( $tokens['colors'], 'slug' ) );
		$this->assertSame( '#74aaff', $tokens['colors'][0]['dark'] );
		$this->assertArrayNotHasKey( 'dark', $tokens['colors'][1] );
		$this->assertSame( 'Inter, sans-serif', $tokens['fonts'][0]['stack'] );
		$this->assertSame( 'big', $tokens['sizes'][0]['slug'] );
	}

	public function test_managed_colors_keep_their_saved_value(): void {
		GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'primary', 'name' => 'Primary', 'value' => '#111111' ) ) ) );
		$filter = static fn() => array( 'primary' => '#abcdef', 'link' => '#123456' );
		add_filter( 'wee_builder_managed_colors', $filter );

		$tokens = TokensPage::from_form( array( 'colors' => array(
			array( 'slug' => 'primary', 'name' => 'Primary', 'value' => '#abcdef' ),
			array( 'slug' => 'link', 'name' => 'Link', 'value' => '#123456' ),
			array( 'slug' => 'free', 'name' => 'Free', 'value' => '#222222' ),
		) ) );
		remove_filter( 'wee_builder_managed_colors', $filter );

		$this->assertSame( array( 'primary' => '#111111', 'free' => '#222222' ), array_column( $tokens['colors'], 'value', 'slug' ), 'managed value never saved; a managed slug that was never saved is dropped' );
	}

	public function test_bad_values_are_dropped_by_the_normal_sanitizer(): void {
		$tokens = GlobalStyles::sanitize( TokensPage::from_form( array( 'colors' => array( array( 'slug' => 'x', 'name' => 'X', 'value' => 'url(javascript:1)' ) ) ) ) );

		$this->assertSame( array(), $tokens['colors'] );
	}
}
