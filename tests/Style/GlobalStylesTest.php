<?php
/**
 * Style\GlobalStyles: sanitizing (parity with the editor through
 * tests/fixtures/model/global-styles-cases.json), CSS custom properties,
 * the option and the theme.json tokens.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Style\Compiler;
use WeeBuilder\Style\GlobalStyles;

class GlobalStylesTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( GlobalStyles::OPTION );
		parent::tear_down();
	}

	public function test_parity_fixture(): void {
		$fixture = json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/model/global-styles-cases.json' ), true );

		$this->assertGreaterThanOrEqual( 10, count( $fixture['cases'] ) );

		foreach ( $fixture['cases'] as $case ) {
			$this->assertSame( $case['expected'], GlobalStyles::sanitize( $case['input'] ), $case['name'] );
		}
	}

	public function test_defaults_are_clean_and_used_until_saved(): void {
		$defaults = GlobalStyles::defaults();

		$this->assertSame( $defaults, GlobalStyles::sanitize( $defaults ), 'the bundled defaults pass the sanitizer' );
		$this->assertSame( $defaults, GlobalStyles::get() );
		$this->assertNotEmpty( $defaults['colors'] );
		$this->assertNotEmpty( $defaults['fonts'] );
		$this->assertNotEmpty( $defaults['sizes'] );

		$saved = GlobalStyles::save(
			array(
				'colors' => array( array( 'slug' => 'Brand', 'name' => '<i>Brand</i>', 'value' => '#ABC' ) ),
				'fonts'  => array(),
				'sizes'  => 'nope',
			)
		);

		$this->assertSame( array( array( 'slug' => 'brand', 'name' => 'Brand', 'value' => '#abc' ) ), $saved['colors'] );
		$this->assertSame( $saved, GlobalStyles::get() );
		$this->assertSame( $saved, get_option( GlobalStyles::OPTION ) );
	}

	public function test_css_custom_properties(): void {
		$css = GlobalStyles::css(
			array(
				'colors' => array( array( 'slug' => 'primary', 'value' => '#123456' ) ),
				'fonts'  => array(
					array( 'slug' => 'body', 'stack' => '"Open Sans", 1942 report, sans-serif' ),
				),
				'sizes'  => array( array( 'slug' => 'xl', 'value' => 'clamp(2rem, 1rem + 2vw, 3rem)' ) ),
			)
		);

		$this->assertSame( ':root{--wee-color-primary:#123456;--wee-font-body:"Open Sans", "1942 report", sans-serif;--wee-size-xl:clamp(2rem, 1rem + 2vw, 3rem)}', $css );
		$this->assertSame( '', GlobalStyles::css( array( 'colors' => array() ) ) );
		$this->assertStringNotContainsString( '<', GlobalStyles::css( array( 'colors' => array( array( 'slug' => 'x', 'value' => '</style><script>' ) ) ) ) );
		$this->assertStringStartsWith( ':root{--wee-color-primary:#3858e9', GlobalStyles::css() );
	}

	public function test_tokens_pass_the_compiler(): void {
		foreach ( array( 'color' => 'var(--wee-color-primary)', 'fontFamily' => 'var(--wee-font-body)', 'fontSize' => 'var(--wee-size-xl)', 'backgroundColor' => 'var(--wp--preset--color--base)' ) as $key => $value ) {
			$this->assertStringContainsString( $value, Compiler::compile( '.x', array( 'desktop' => array( $key => $value ) ) ), $key );
		}
		$this->assertSame( '', Compiler::compile( '.x', array( 'desktop' => array( 'fontFamily' => '"Open Sans"' ) ) ), 'quotes stay forbidden' );

		$sanitizer = new WeeBuilder\Model\Sanitizer();
		foreach ( array( 'var(--wee-color-primary)', 'var(--wp--preset--color--base)' ) as $token ) {
			$this->assertSame( $token, $sanitizer->color( $token ) );
		}
		$this->assertNull( $sanitizer->color( 'var(--evil)' ), 'other custom properties stay rejected' );
		$this->assertSame( array( 'desktop' => array( 'fontFamily' => 'var(--wee-font-body)', 'fontSize' => 'var(--wee-size-xl)', 'fontStyle' => 'italic' ) ), $sanitizer->style( array( 'desktop' => array( 'fontFamily' => 'var(--wee-font-body)', 'fontSize' => 'var(--wee-size-xl)', 'fontStyle' => 'italic', 'bogusProp' => 'x' ) ) ) );
	}

	public function test_managed_colors_override_saved_ones(): void {
		GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'primary', 'name' => 'P', 'value' => '#111111' ), array( 'slug' => 'light', 'name' => 'L', 'value' => '#eeeeee' ) ) ) );
		$filter = static fn() => array( 'primary' => '#abcdef', 'Bad Slug!' => '#fff', 'accent' => 'not-a-colour', 'brand' => '#123456' );
		add_filter( 'wee_builder_managed_colors', $filter );

		$this->assertSame( array( 'primary' => '#abcdef', 'brand' => '#123456' ), GlobalStyles::managed(), 'bad slug and bad colour are dropped' );
		$css = GlobalStyles::css();
		$this->assertStringContainsString( '--wee-color-primary:#abcdef', $css );
		$this->assertStringNotContainsString( '--wee-color-primary:#111111', $css );
		$this->assertStringContainsString( '--wee-color-light:#eeeeee', $css, 'unmanaged colours stay' );
		$this->assertStringContainsString( '--wee-color-brand:#123456', $css );

		remove_filter( 'wee_builder_managed_colors', $filter );
		$this->assertSame( array(), GlobalStyles::managed() );
	}

	public function test_managed_fonts_and_sizes_override_saved_ones(): void {
		GlobalStyles::save( array(
			'fonts' => array( array( 'slug' => 'body', 'name' => 'Body', 'stack' => 'Georgia, serif', 'lineHeight' => '1.2' ) ),
			'sizes' => array( array( 'slug' => 'm', 'name' => 'M', 'value' => '1rem' ) ),
		) );
		$fonts = static fn() => array( 'body' => array( 'stack' => 'Arial, sans-serif', 'size' => '17px', 'lineHeight' => '1.6' ), 'heading' => array( 'stack' => 'Inter, sans-serif', 'variant' => '700' ), 'bad' => array( 'stack' => '' ) );
		$sizes = static fn() => array( 'm' => '1.1rem', 'h1' => '2em', 'nope' => 'url(x)' );
		add_filter( 'wee_builder_managed_fonts', $fonts );
		add_filter( 'wee_builder_managed_sizes', $sizes );

		$this->assertSame( array( 'body', 'heading' ), array_keys( GlobalStyles::managed_fonts() ) );
		$this->assertSame( array( 'm' => '1.1rem', 'h1' => '2em' ), GlobalStyles::managed_sizes() );
		$css = GlobalStyles::css();
		$this->assertStringContainsString( '--wee-font-body:Arial, sans-serif', $css );
		$this->assertStringNotContainsString( 'Georgia', $css );
		$this->assertStringContainsString( '--wee-fontset-body-size:17px', $css );
		$this->assertStringContainsString( '--wee-fontset-body-lh:1.6', $css );
		$this->assertStringContainsString( '--wee-font-heading:Inter, sans-serif', $css );
		$this->assertStringContainsString( '--wee-fontset-heading-weight:700', $css );
		$this->assertStringContainsString( '--wee-size-m:1.1rem', $css );
		$this->assertStringContainsString( '--wee-size-h1:2em', $css );
		$this->assertStringNotContainsString( '--wee-size-m:1rem', $css );

		$names = array_column( GlobalStyles::with_managed( GlobalStyles::get() )['fonts'], 'name', 'slug' );
		$this->assertSame( 'heading', $names['heading'], 'a managed font without a name is named by its slug' );

		remove_filter( 'wee_builder_managed_fonts', $fonts );
		remove_filter( 'wee_builder_managed_sizes', $sizes );
		$this->assertSame( array(), GlobalStyles::managed_fonts() );
		$this->assertSame( array(), GlobalStyles::managed_sizes() );
	}

	public function test_theme_tokens(): void {
		$theme = GlobalStyles::theme();

		$this->assertSame( array( 'colors', 'fonts', 'sizes' ), array_keys( $theme ) );

		foreach ( $theme as $kind => $items ) {
			$this->assertLessThanOrEqual( GlobalStyles::MAX_ITEMS, count( $items ) );
			foreach ( $items as $item ) {
				$this->assertMatchesRegularExpression( '/\Avar\(--wp--preset--(color|font-family|font-size)--[a-z0-9-]+\)\z/', $item['value'], $kind );
			}
		}

		if ( wp_theme_has_theme_json() ) {
			$this->assertNotEmpty( $theme['colors'], 'the block theme palette is offered' );
		}
	}
}
