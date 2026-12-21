<?php
/**
 * Pricing List widget (patches 848, 849): plan columns, feature rows, group headings, value marks, buttons.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Registry;
use WeeBuilder\Render\Renderer;

class PricingListTest extends WP_UnitTestCase {

	private static function render( array $content ): string {
		return ( new Renderer() )->render(
			array(
				'version' => 1,
				'root'    => array(
					array(
						'type'     => 'container',
						'children' => array(
							array(
								'type'     => 'column',
								'children' => array(
									array(
										'id'      => 'n_0000f848',
										'type'    => 'pricing-list',
										'content' => $content,
									),
								),
							),
						),
					),
				),
			)
		);
	}

	public function test_default_table_has_the_three_plans_and_the_sample_rows(): void {
		$html = self::render( array() );
		$this->assertStringContainsString( 'wee-plist', $html );
		$this->assertStringContainsString( 'Complete Feature Comparison', $html );
		$this->assertStringContainsString( '>Pro+<', $html );
		$this->assertStringContainsString( 'Core Features', $html );
		$this->assertStringContainsString( 'wee-plist__yes', $html );
		$this->assertStringContainsString( 'wee-plist__no', $html );
	}

	public function test_values_become_marks_infinity_dash_or_text(): void {
		$html = self::render(
			array(
				'columns' => array( array( 'name' => 'A' ), array( 'name' => 'B' ), array( 'name' => 'C' ), array( 'name' => 'D' ) ),
				'rows'    => array( array( 'kind' => 'row', 'label' => 'Seats', 'values' => 'inf | 5 users | no | dash' ) ),
			)
		);
		$this->assertStringContainsString( 'wee-plist__inf', $html );
		$this->assertStringContainsString( '5 users', $html );
		$this->assertStringContainsString( 'wee-plist__no', $html );
		$this->assertStringContainsString( 'wee-plist__dash', $html );
	}

	public function test_yes_with_text_shows_the_mark_and_the_text(): void {
		$html = self::render(
			array(
				'columns' => array( array( 'name' => 'A' ) ),
				'rows'    => array( array( 'kind' => 'row', 'label' => 'Shop', 'values' => 'yes: Advanced' ) ),
			)
		);
		$this->assertStringContainsString( 'wee-plist__val', $html );
		$this->assertStringContainsString( 'wee-plist__yes', $html );
		$this->assertStringContainsString( '>Advanced<', $html );
	}

	public function test_a_missing_value_leaves_an_empty_cell(): void {
		$html = self::render(
			array(
				'columns' => array( array( 'name' => 'A' ), array( 'name' => 'B' ) ),
				'rows'    => array( array( 'kind' => 'row', 'label' => 'Only one', 'values' => 'yes' ) ),
			)
		);
		$this->assertSame( 2, substr_count( $html, 'wee-plist__cell' ) );
		$this->assertSame( 1, substr_count( $html, 'wee-plist__yes' ) );
	}

	public function test_highlight_buttons_and_drawn_marks(): void {
		$html = self::render(
			array(
				'iconStyle' => 'mark',
				'columns'   => array(
					array( 'name' => 'Pro', 'highlight' => true, 'buttonText' => 'Buy Now', 'buttonStyle' => 'outline', 'buttonLink' => array( 'url' => 'https://example.com/buy', 'target' => '_blank', 'rel' => '' ) ),
				),
				'rows'      => array( array( 'kind' => 'row', 'label' => 'Thing', 'values' => 'yes' ) ),
			)
		);
		$this->assertStringContainsString( 'is-hl', $html );
		$this->assertStringContainsString( 'Buy Now', $html );
		$this->assertStringContainsString( 'wee-plist__btn--outline', $html );
		$this->assertStringContainsString( 'href="https://example.com/buy"', $html );
		$this->assertStringContainsString( 'wee-plist__mark', $html );
		$this->assertStringContainsString( '<svg', $html );
	}

	public function test_old_price_sticker_cta_label_and_group_bar(): void {
		$html = self::render(
			array(
				'featureLabel' => 'Save BIG',
				'featureStyle' => 'sticker',
				'ctaLabel'     => 'Plan Comparison',
				'groupLayout'  => 'bar',
				'iconStyle'    => 'circle',
				'columns'      => array( array( 'name' => 'Pro', 'wasPrice' => '$99.00', 'subtitle' => '$59.40' ) ),
				'rows'         => array( array( 'kind' => 'group', 'label' => 'Core' ), array( 'kind' => 'row', 'label' => 'A', 'values' => 'yes' ) ),
			)
		);
		$this->assertStringContainsString( 'wee-plist__sticker', $html );
		$this->assertStringContainsString( '<s class="wee-plist__was">$99.00</s>', $html );
		$this->assertStringContainsString( 'Plan Comparison', $html );
		$this->assertStringContainsString( 'wee-plist__group--bar', $html );
		$this->assertStringContainsString( 'colspan="2"', $html );
		$this->assertStringContainsString( 'wee-plist__badge', $html );
	}

	public function test_a_row_link_wraps_the_name(): void {
		$html = self::render(
			array(
				'columns' => array( array( 'name' => 'A' ) ),
				'rows'    => array( array( 'kind' => 'row', 'label' => 'Shop', 'link' => array( 'url' => 'https://example.com/shop' ), 'values' => 'yes' ) ),
			)
		);
		$this->assertStringContainsString( '<a class="wee-plist__lnk" href="https://example.com/shop">Shop</a>', $html );
	}

	public function test_colours_must_be_hex_or_a_theme_variable(): void {
		$html = self::render( array( 'headBg' => '#112233', 'lineColor' => 'expression(alert(1))', 'rowBg' => 'var(--wee-color-bg)' ) );
		$this->assertStringContainsString( '--wee-pl-head-bg:#112233', $html );
		$this->assertStringContainsString( '--wee-pl-row-bg:var(--wee-color-bg)', $html );
		$this->assertStringNotContainsString( 'expression', $html );
	}

	public function test_text_is_escaped_and_no_plans_renders_nothing(): void {
		$html = self::render( array( 'columns' => array( array( 'name' => '<b>x</b>' ) ), 'rows' => array( array( 'kind' => 'row', 'label' => '<i>y</i>', 'values' => 'yes' ) ) ) );
		$this->assertStringNotContainsString( '<b>x</b>', $html );
		$this->assertStringNotContainsString( '<i>y</i>', $html );
		// The repeater pads to its minimum of one plan, so an empty list through the renderer still shows one; the element itself prints nothing without plans.
		$this->assertSame( '', Registry::instance()->get( 'pricing-list' )->render( array( 'type' => 'pricing-list', 'content' => array( 'columns' => array() ) ), '' ) );
	}
}
