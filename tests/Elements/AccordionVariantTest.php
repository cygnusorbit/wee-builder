<?php
/**
 * Accordion boxed variant, heading title font and openItem setting (patch 745).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class AccordionVariantTest extends WP_UnitTestCase {

	private static function render( array $content ): string {
		$doc = array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => 'n_0000c001',
					'type'     => 'container',
					'children' => array(
						array(
							'id'       => 'n_0000c002',
							'type'     => 'column',
							'children' => array(
								array(
									'id'      => 'n_0000e001',
									'type'    => 'accordion',
									'content' => $content,
								),
							),
						),
					),
				),
			),
		);

		return ( new Renderer( null, false ) )->render( $doc );
	}

	private static function items(): array {
		return array(
			array( 'title' => 'Q1', 'content' => 'A1' ),
			array( 'title' => 'Q2', 'content' => 'A2' ),
			array( 'title' => 'Q3', 'content' => 'A3' ),
		);
	}

	public function test_defaults_add_no_variant_classes(): void {
		$html = self::render( array( 'items' => self::items() ) );

		$this->assertStringNotContainsString( 'wee-accordion--boxed', $html );
		$this->assertStringNotContainsString( 'wee-accordion--title-heading', $html );
	}

	public function test_boxed_and_heading_title_add_their_classes(): void {
		$html = self::render( array( 'items' => self::items(), 'variant' => 'boxed', 'titleFont' => 'heading', 'icon' => 'plus' ) );

		$this->assertStringContainsString( 'class="wee-accordion wee-accordion--icon-plus wee-accordion--boxed wee-accordion--title-heading ', $html );
	}

	public function test_unknown_variant_and_title_font_are_ignored(): void {
		$html = self::render( array( 'items' => self::items(), 'variant' => 'weird', 'titleFont' => 'comic' ) );

		$this->assertStringNotContainsString( 'wee-accordion--boxed', $html );
		$this->assertStringNotContainsString( 'wee-accordion--title-heading', $html );
	}

	public function test_open_item_opens_only_that_item(): void {
		$html = self::render( array( 'items' => self::items(), 'firstOpen' => true, 'openItem' => 2 ) );

		$this->assertSame( 1, substr_count( $html, ' open>' ) );
		$this->assertMatchesRegularExpression( '/<details[^>]* open><summary[^>]*><span class="wee-accordion__label">Q2</', $html );
	}

	public function test_open_item_zero_or_out_of_range_falls_back(): void {
		$zero = self::render( array( 'items' => self::items(), 'firstOpen' => true, 'openItem' => 0 ) );
		$this->assertMatchesRegularExpression( '/<details[^>]* open><summary[^>]*><span class="wee-accordion__label">Q1</', $zero );

		$far = self::render( array( 'items' => self::items(), 'firstOpen' => false, 'openItem' => 9 ) );
		$this->assertStringNotContainsString( ' open>', $far );
	}
}
