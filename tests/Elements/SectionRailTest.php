<?php
/**
 * Section rail element (patch 339): anchors, sanitising, side and part toggles.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class SectionRailTest extends WP_UnitTestCase {

	private static function render( array $content = array() ): string {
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
										'id'      => 'n_0000e001',
										'type'    => 'section-rail',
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

	public function test_renders_anchor_links_and_parts(): void {
		$html = self::render( array( 'sections' => "Lineup | #lineup\nFAQ | #faq" ) );
		$this->assertStringContainsString( 'data-wee-rail', $html );
		$this->assertStringContainsString( 'href="#lineup"', $html );
		$this->assertStringContainsString( '>FAQ</a>', $html );
		$this->assertStringContainsString( 'wee-rail__ruler', $html );
		$this->assertStringContainsString( 'data-wee-rail-pct', $html );
		$this->assertStringContainsString( 'data-wee-rail-title', $html );
	}

	public function test_only_same_page_anchors_are_kept(): void {
		$html = self::render( array( 'sections' => "Evil | javascript:alert(1)\nOut | https://example.com/#x\nOk | #ok\n | #nolabel" ) );
		$this->assertStringNotContainsString( 'javascript:', $html );
		$this->assertStringNotContainsString( 'example.com', $html );
		$this->assertStringContainsString( 'href="#ok"', $html );
		$this->assertStringNotContainsString( '#nolabel', $html );
	}

	public function test_labels_are_escaped(): void {
		$html = self::render( array( 'sections' => 'A <b>x</b> | #a' ) );
		$this->assertStringNotContainsString( '<b>x</b>', $html );
	}

	public function test_side_width_and_toggles(): void {
		$html = self::render( array( 'side' => 'left', 'width' => 80, 'showRuler' => false, 'showPercent' => false, 'showTitle' => false ) );
		$this->assertStringContainsString( 'wee-rail--left', $html );
		$this->assertStringContainsString( '--wee-rail-w:80px', $html );
		$this->assertStringNotContainsString( 'wee-rail__ruler', $html );
		$this->assertStringNotContainsString( 'data-wee-rail-pct', $html );
		$this->assertStringNotContainsString( 'data-wee-rail-title', $html );
	}

	public function test_bad_side_and_width_fall_back(): void {
		$html = self::render( array( 'side' => 'top', 'width' => 9999 ) );
		$this->assertStringContainsString( 'wee-rail--right', $html );
		$this->assertStringContainsString( '--wee-rail-w:120px', $html );
	}
}
