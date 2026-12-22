<?php
/**
 * Checklist and Content Boxes elements (patch 979).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class ChecklistContentBoxesTest extends WP_UnitTestCase {

	private static function render( array $node ): string {
		return ( new Renderer() )->render(
			array(
				'version' => 1,
				'root'    => array(
					array(
						'type'     => 'container',
						'children' => array(
							array(
								'type'     => 'column',
								'children' => array( $node ),
							),
						),
					),
				),
			)
		);
	}

	public function test_checklist_renders_items_with_icons(): void {
		$html = self::render( array( 'type' => 'checklist', 'content' => array( 'items' => array( array( 'icon' => 'check', 'text' => 'One' ), array( 'icon' => 'check', 'text' => 'Two' ) ), 'circle' => true, 'dividers' => true, 'iconSize' => 20 ) ) );

		$this->assertStringContainsString( 'wee-checklist--circle', $html );
		$this->assertStringContainsString( 'wee-checklist--divided', $html );
		$this->assertStringContainsString( '--wee-checklist-size:20px', $html );
		$this->assertSame( 2, substr_count( $html, 'wee-checklist__item' ) );
		$this->assertStringContainsString( '<span class="wee-checklist__text">Two</span>', $html );
	}

	public function test_checklist_skips_empty_rows_and_empty_lists(): void {
		$html = self::render( array( 'type' => 'checklist', 'content' => array( 'items' => array( array( 'icon' => 'check', 'text' => '   ' ) ) ) ) );

		$this->assertStringNotContainsString( 'wee-checklist', $html );
	}

	public function test_content_boxes_layout_columns_and_link(): void {
		$html = self::render( array( 'type' => 'content-boxes', 'content' => array( 'layout' => 'icon-boxed', 'columns' => 2, 'boxes' => array( array( 'icon' => 'star', 'title' => 'A', 'text' => 'B', 'link' => array( 'url' => 'https://example.com/', 'target' => '' ), 'linkText' => 'Read more' ) ) ) ) );

		$this->assertStringContainsString( 'wee-content-boxes--icon-boxed', $html );
		$this->assertStringContainsString( '--wee-cb-cols:2', $html );
		$this->assertStringContainsString( 'wee-content-box__icon', $html );
		$this->assertStringContainsString( '<a class="wee-content-box__link" href="https://example.com/">Read more</a>', $html );
	}

	public function test_content_boxes_clean_layouts_have_no_icon_and_bad_layout_falls_back(): void {
		$clean = self::render( array( 'type' => 'content-boxes', 'content' => array( 'layout' => 'clean-vertical', 'boxes' => array( array( 'icon' => 'star', 'title' => 'A', 'text' => 'B' ) ) ) ) );
		$bad   = self::render( array( 'type' => 'content-boxes', 'content' => array( 'layout' => 'nope', 'boxes' => array( array( 'icon' => 'star', 'title' => 'A', 'text' => 'B' ) ) ) ) );

		$this->assertStringNotContainsString( 'wee-content-box__icon', $clean );
		$this->assertStringContainsString( 'wee-content-boxes--icon-on-top', $bad );
	}

	public function test_content_boxes_link_without_text_renders_no_link(): void {
		$html = self::render( array( 'type' => 'content-boxes', 'content' => array( 'boxes' => array( array( 'title' => 'A', 'link' => array( 'url' => 'https://example.com/' ) ) ) ) ) );

		$this->assertStringNotContainsString( 'wee-content-box__link', $html );
	}
}
