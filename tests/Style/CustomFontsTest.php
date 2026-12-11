<?php
/**
 * Custom fonts in Style\GlobalStyles: sanitizing (parity with the editor) and @font-face.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Style\GlobalStyles;

class CustomFontsTest extends WP_UnitTestCase {

	public function test_names_and_urls(): void {
		$this->assertSame( 'My Font-1', GlobalStyles::custom_font_name( ' My  Font-1 ' ) );
		$this->assertNull( GlobalStyles::custom_font_name( 'Baloo 2' ) );
		$this->assertSame( '/wp-content/uploads/a.woff', GlobalStyles::font_url( '/wp-content/uploads/a.woff' ) );
		$this->assertNull( GlobalStyles::font_url( '//evil.test/a.woff' ) );
		$this->assertNull( GlobalStyles::font_url( 'javascript:alert(1)' ) );
		$this->assertNull( GlobalStyles::font_url( 'https://x.test/a").woff' ) );
	}

	public function test_sanitize_matches_the_editor_rules(): void {
		$out = GlobalStyles::sanitize(
			array(
				'customFonts' => array(
					array(
						'name'  => 'Acme',
						'woff2' => 'https://x.test/a.woff2',
						'ttf'   => '/a.ttf',
					),
					array( 'name' => 'NoFiles' ),
					array(
						'name'   => 'Acme',
						'weight' => '700',
						'style'  => 'italic',
						'woff'   => '/b.woff',
					),
				),
			)
		);

		$this->assertSame(
			array(
				array(
					'name'   => 'Acme',
					'weight' => '400',
					'style'  => 'normal',
					'woff2'  => 'https://x.test/a.woff2',
					'ttf'    => '/a.ttf',
				),
				array(
					'name'   => 'Acme',
					'weight' => '700',
					'style'  => 'italic',
					'woff'   => '/b.woff',
				),
			),
			$out['customFonts']
		);
		$this->assertArrayNotHasKey( 'customFonts', GlobalStyles::sanitize( array() ) );
	}

	public function test_css_has_font_face_rules(): void {
		$css = GlobalStyles::css( array( 'customFonts' => array( array( 'name' => 'Acme', 'weight' => '700', 'woff2' => '/a.woff2', 'ttf' => '/a.ttf' ) ) ) );

		$this->assertStringStartsWith( '@font-face{font-family:"Acme";font-weight:700;font-style:normal;font-display:swap;src:url("/a.woff2") format("woff2"),url("/a.ttf") format("truetype")}', $css );
	}
}
