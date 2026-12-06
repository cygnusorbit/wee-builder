<?php
/**
 * Richtext parity: the server sanitiser (Model\Sanitizer::richtext, wp_kses)
 * and the editor's inline-editing sanitiser (src/editor/support/richtext.js,
 * checked by richtext.test.js) give the same HTML for every case in
 * tests/fixtures/model/richtext-cases.json. Output is compared through
 * tests/Support/Html::normalize() so the test passes on WordPress 7.1 and
 * trunk (kses attribute order and `<br />`).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\Sanitizer;
use WeeBuilderTests\Html;

class RichtextParityTest extends WP_UnitTestCase {

	private static function fixture(): array {
		$data = json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/model/richtext-cases.json' ), true );

		return is_array( $data ) ? $data : array();
	}

	public function test_allowed_tags_match_the_sanitizer(): void {
		$expected = array();
		foreach ( Sanitizer::RICHTEXT_TAGS as $tag => $attrs ) {
			$names = array_keys( $attrs );
			sort( $names );
			$expected[ $tag ] = $names;
		}
		ksort( $expected );

		$this->assertSame( $expected, self::fixture()['allowedTags'] );
	}

	public function test_every_case_matches(): void {
		$cases = self::fixture()['cases'];
		$this->assertGreaterThan( 20, count( $cases ) );

		$sanitizer = new Sanitizer();
		foreach ( $cases as $case ) {
			$this->assertSame( $case['expected'], Html::normalize( $case['expected'] ), $case['name'] . ' (expected is canonical)' );
			$this->assertSame( $case['expected'], Html::normalize( $sanitizer->richtext( $case['input'] ) ), $case['name'] );
		}
	}

	public function test_rejected_href_is_removed_not_cut_down(): void {
		$sanitizer = new Sanitizer();

		$this->assertSame( '<a>l</a>', $sanitizer->richtext( '<a href="javascript:alert(1)">l</a>' ) );
		$this->assertSame( '<a>w</a>', $sanitizer->richtext( '<a href="/wiki/Category:Foo">w</a>' ) );
		$this->assertStringNotContainsString( 'href', $sanitizer->richtext( '<a href="data:text/html,x" target="_blank">d</a>' ) );
		$this->assertStringNotContainsString( 'alert', $sanitizer->richtext( '<a href="&#x6A;avascript:alert(1)">e</a>x' ) );
		// No remainder in the stored post_content either (wp_kses would print href="alert(1)").
		$this->assertStringNotContainsString( 'href', \WeeBuilder\Support\RichText::kses( '<a href="JAVASCRIPT:alert(1)">x</a>' ) );
	}

	public function test_kses_filter_is_restored_after_use(): void {
		( new Sanitizer() )->richtext( '<a href="javascript:x">l</a>' );

		$this->assertContains( 'href', wp_kses_uri_attributes() );
		$this->assertSame( 'alert(1)', wp_kses_bad_protocol( 'javascript:alert(1)', array( 'http' ) ) );
	}

	public function test_text_and_panel_output_drop_unsafe_hrefs_from_stored_data(): void {
		$text = \WeeBuilder\Elements\Registry::instance()->get( 'text' );
		$html = $text->render( array( 'id' => 'n_00000001', 'type' => 'text', 'content' => array( 'html' => '<a href="javascript:alert(1)">x</a>' ) ), '' );

		$this->assertStringNotContainsString( 'href', $html );
		$this->assertStringNotContainsString( 'alert', $html );
	}

	public function test_stricter_editor_cases_are_still_safe_on_the_server(): void {
		$sanitizer = new Sanitizer();
		foreach ( self::fixture()['jsStricter'] as $case ) {
			$out = strtolower( $sanitizer->richtext( $case['input'] ) );
			foreach ( array( '<script', '<style', 'javascript:', 'data:' ) as $bad ) {
				$this->assertStringNotContainsString( $bad, $out, $case['name'] );
			}
		}
	}
}
