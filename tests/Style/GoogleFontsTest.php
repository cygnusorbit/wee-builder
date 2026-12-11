<?php
/**
 * Style\GoogleFonts: the @import for the Google families a CSS string uses.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Style\GoogleFonts;

class GoogleFontsTest extends WP_UnitTestCase {

	public function test_list_is_loaded(): void {
		$names = GoogleFonts::names();

		$this->assertGreaterThan( 1000, count( $names ) );
		$this->assertArrayHasKey( 'Open Sans', $names );
	}

	public function test_no_google_family_means_no_import(): void {
		$this->assertSame( '', GoogleFonts::import( '' ) );
		$this->assertSame( '', GoogleFonts::import( '.a{font-family:Arial, sans-serif}' ) );
		$this->assertSame( '', GoogleFonts::import( '.a{font-size:12px;color:red}' ) );
	}

	public function test_families_in_elements_and_tokens_are_imported_once(): void {
		$css = ':root{--wee-font-heading:"Baloo 2", sans-serif}.a{font-family:Open Sans, sans-serif}.b{font-family:Open Sans}';

		$this->assertSame(
			'@import url("https://fonts.googleapis.com/css2?family=Baloo+2&family=Open+Sans&display=swap");',
			GoogleFonts::import( $css )
		);
	}

	public function test_typography_set_variables_are_not_font_families(): void {
		$this->assertSame( '', GoogleFonts::import( ':root{--wee-fontset-heading-size:Roboto}' ) );
	}
}
