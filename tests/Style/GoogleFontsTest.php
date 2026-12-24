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

	public function test_font_display_follows_the_filter(): void { // wee-patch-1194
		$css = '.a{font-family:Open Sans}';

		$this->assertStringContainsString( '&display=swap', GoogleFonts::import( $css ) );

		$block = static fn() => 'block';
		add_filter( 'wee_builder_font_display', $block );
		$this->assertStringContainsString( '&display=block', GoogleFonts::import( $css ) );
		add_filter( 'wee_builder_font_display', static fn() => 'evil;}', 20 );
		$this->assertSame( 'swap', GoogleFonts::display() );
		remove_all_filters( 'wee_builder_font_display' );
	}

	public function test_standard_fonts_list_is_loaded(): void { // wee-patch-1192
		$list = GoogleFonts::standard();

		$this->assertCount( 20, $list );
		$this->assertContains( 'Arial, Helvetica, sans-serif', $list );
	}

	public function test_no_google_family_means_no_import(): void {
		$this->assertSame( '', GoogleFonts::import( '' ) );
		$this->assertSame( '', GoogleFonts::import( '.a{font-family:Arial, sans-serif}' ) );
		$this->assertSame( '', GoogleFonts::import( '.a{font-size:12px;color:red}' ) );
	}

	public function test_families_in_elements_and_tokens_are_imported_once(): void {
		$css = ':root{--wee-font-heading:"Baloo 2", sans-serif}.a{font-family:Open Sans, sans-serif}.b{font-family:Open Sans}';

		$this->assertSame(
			'@import url("https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;700&family=Open+Sans:wght@400;700&display=swap");',
			GoogleFonts::import( $css )
		);
	}

	public function test_weights_used_in_the_css_are_requested(): void { // wee-patch-1201
		$this->assertSame(
			'@import url("https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;700;900&display=swap");',
			GoogleFonts::import( '.a{font-family:Open Sans;font-weight:900}.b{font-weight:300}.c{font-weight:700}' )
		);
	}

	public function test_typography_set_variables_are_not_font_families(): void {
		$this->assertSame( '', GoogleFonts::import( ':root{--wee-fontset-heading-size:Roboto}' ) );
	}

	public function test_families_with_a_width_axis_are_imported_with_it(): void {
		$css = '.a{font-family:Archivo, sans-serif;font-stretch:125%}.b{font-family:Anybody}';

		$this->assertSame(
			'@import url("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Anybody:wdth,wght@50..150,100..900&display=swap");',
			GoogleFonts::import( $css )
		);
		$this->assertSame(
			'@import url("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap");',
			GoogleFonts::import( '.a{font-family:Archivo}' )
		);
	}

	public function test_plus_jakarta_sans_is_imported_with_its_weight_axis(): void {
		$this->assertSame(
			'@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200..800&display=swap");',
			GoogleFonts::import( '.a{font-family:"Eudoxus Sans", "Plus Jakarta Sans", sans-serif}' )
		);
	}
}
