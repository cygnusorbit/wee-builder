<?php
/**
 * The golden-comparison helper (tests/Support/Html.php).
 *
 * @package WeeBuilder
 */

use WeeBuilderTests\Html;

class HtmlTest extends WP_UnitTestCase {

	public function test_br_forms_are_one(): void {
		$this->assertSame( 'a<br>b<br>c<br>d', Html::normalize( 'a<br />b<br/>c<br>d' ) );
	}

	public function test_attributes_are_sorted_and_double_quoted(): void {
		$this->assertSame(
			'<a href="https://example.com/" rel="nofollow" target="_blank">ok</a>',
			Html::normalize( '<a target="_blank" rel=\'nofollow\' href="https://example.com/">ok</a>' )
		);
		$this->assertSame( '<a href="x">u</a>', Html::normalize( '<a href=x>u</a>' ) );
	}

	public function test_tag_names_are_lower_cased_and_text_is_kept(): void {
		$this->assertSame( '<strong>Up &amp; Down &gt; 1</strong>', Html::normalize( '<STRONG>Up &amp; Down &gt; 1</STRONG>' ) );
		$this->assertSame( 'x<!-- c -->y', Html::normalize( 'x<!-- c -->y' ) );
	}

	public function test_both_wordpress_outputs_compare_equal(): void {
		$old = '<p class="wee-text wee-n-n_1">Hi<br /><a href="https://e.com" target="_blank" rel="noopener">x</a></p>';
		$new = '<p class="wee-text wee-n-n_1">Hi<br><a href="https://e.com" rel="noopener" target="_blank">x</a></p>';
		$this->assertSame( Html::normalize( $old ), Html::normalize( $new ) );
	}

	public function test_deep_normalizes_nested_arrays(): void {
		$this->assertSame(
			array( 'root' => array( array( 'html' => 'a<br>b', 'n' => 1 ) ) ),
			Html::normalize_deep( array( 'root' => array( array( 'html' => 'a<br />b', 'n' => 1 ) ) ) )
		);
	}
}
