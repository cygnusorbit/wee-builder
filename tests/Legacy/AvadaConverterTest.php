<?php
/**
 * Legacy\AvadaConverter: Avada shortcodes to a Wee-Builder tree (wee-patch-1195).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Legacy\AvadaConverter;

class AvadaConverterTest extends WP_UnitTestCase {

	private const PAGE = '[fusion_builder_container hundred_percent="no" padding_top="80px" padding_top_small="24px" background_color="#112233"][fusion_builder_row][fusion_builder_column type="1_2" type_small="1_1"][fusion_title size="1" text_color="#ffffff" content_align="left" content_align_small="center"]Hello &amp; welcome[/fusion_title][fusion_text font_size="24px" content_alignment="left"]Some <strong>bold</strong> text[/fusion_text][fusion_button link="https://example.com/a?x=1" target="_blank" accent_color="#000000"]Go now[/fusion_button][/fusion_builder_column][fusion_builder_column type="1_2"][fusion_imageframe image_id="77|full" image="https://example.com/pic.jpg" alt="A pic" /][fusion_separator top_margin="40" /][fusion_checklist icon="fa-check-circle fas"][fusion_li_item]First[/fusion_li_item][fusion_li_item icon="fa-star far"]Second[/fusion_li_item][/fusion_checklist][zappoppop uid="abc"][fusion_lottie id="3"][/fusion_builder_column][/fusion_builder_row][/fusion_builder_container]';

	private function first( array $nodes, string $type ): ?array {
		foreach ( $nodes as $node ) {
			if ( $type === $node['type'] ) {
				return $node;
			}
			$found = $this->first( $node['children'] ?? array(), $type );
			if ( null !== $found ) {
				return $found;
			}
		}

		return null;
	}

	public function test_detects_avada_content(): void {
		$this->assertTrue( AvadaConverter::has_avada( self::PAGE ) );
		$this->assertFalse( AvadaConverter::has_avada( '<p>Plain</p>' ) );
	}

	public function test_container_column_and_responsive_style(): void {
		$r         = AvadaConverter::convert( self::PAGE );
		$container = $r['tree']['root'][0];

		$this->assertSame( 'container', $container['type'] );
		$this->assertSame( 'bleed', $container['content']['contentWidth'] );
		$this->assertSame( '80px', $container['style']['desktop']['padding']['top'] );
		$this->assertSame( '24px', $container['style']['mobile']['padding']['top'] );
		$this->assertSame( '#112233', $container['style']['desktop']['backgroundColor'] );

		$col = $container['children'][0];
		$this->assertSame( 'column', $col['type'] );
		$this->assertSame( '1_2', $col['content']['width'] );
		$this->assertSame( '1_1', $col['content']['widthMobile'] );
		$this->assertCount( 2, $container['children'] );
	}

	public function test_heading_text_and_button(): void {
		$tree    = AvadaConverter::convert( self::PAGE )['tree']['root'];
		$heading = $this->first( $tree, 'heading' );
		$text    = $this->first( $tree, 'text' );
		$button  = $this->first( $tree, 'button' );

		$this->assertSame( 'Hello &amp; welcome', $heading['content']['text'] );
		$this->assertSame( '1', $heading['content']['level'] );
		$this->assertSame( '#ffffff', $heading['style']['desktop']['color'] );
		$this->assertSame( 'center', $heading['style']['mobile']['textAlign'] );
		$this->assertStringContainsString( '<strong>bold</strong>', $text['content']['html'] );
		$this->assertSame( '24px', $text['style']['desktop']['fontSize'] );
		$this->assertSame( 'Go now', $button['content']['text'] );
		$this->assertSame( 'https://example.com/a?x=1', $button['content']['url'] );
		$this->assertTrue( $button['content']['target'] );
	}

	public function test_image_divider_and_checklist(): void {
		$tree = AvadaConverter::convert( self::PAGE )['tree']['root'];
		$img  = $this->first( $tree, 'image' );
		$div  = $this->first( $tree, 'divider' );
		$list = $this->first( $tree, 'checklist' );

		$this->assertSame( 'https://example.com/pic.jpg', $img['content']['image']['url'] );
		$this->assertSame( 'A pic', $img['content']['image']['alt'] );
		$this->assertSame( '40px', $div['style']['desktop']['margin']['top'] );
		$this->assertCount( 2, $list['content']['items'] );
		$this->assertSame( 'fa-solid-check-circle', $list['content']['items'][0]['icon'] );
		$this->assertSame( 'fa-regular-star', $list['content']['items'][1]['icon'] );
		$this->assertSame( 'Second', $list['content']['items'][1]['text'] );
	}

	public function test_image_url_can_be_the_element_text(): void { // wee-patch-1196
		$r   = AvadaConverter::convert( '[fusion_builder_container][fusion_builder_row][fusion_builder_column type="1_1"][fusion_imageframe image_id="1101|full"]https://example.com/a.png[/fusion_imageframe][/fusion_builder_column][/fusion_builder_row][/fusion_builder_container]' );
		$img = $this->first( $r['tree']['root'], 'image' );

		$this->assertSame( 'https://example.com/a.png', $img['content']['image']['url'] );
	}

	public function test_content_boxes_use_the_builder_type_and_survive_normalising(): void { // wee-patch-1197
		$r = AvadaConverter::convert( '[fusion_builder_container][fusion_builder_row][fusion_builder_column type="1_1"][fusion_content_boxes layout="icon-on-side" columns="1" icon_size="36"][fusion_content_box title="Accountability" icon="fa-check-circle fas" linktext="Read More" link="https://example.com/a"]<p>Ensure success.</p>[/fusion_content_box][/fusion_content_boxes][/fusion_builder_column][/fusion_builder_row][/fusion_builder_container]' );
		$cb = $this->first( $r['tree']['root'], 'content-boxes' );

		$this->assertNotNull( $cb );
		$this->assertSame( 'icon-on-side', $cb['content']['layout'] );
		$this->assertSame( 36, $cb['content']['iconSize'] );
		$this->assertSame( 'Accountability', $cb['content']['boxes'][0]['title'] );
		$this->assertSame( 'Read More', $cb['content']['boxes'][0]['linkText'] );
		$this->assertSame( 'Ensure success.', $cb['content']['boxes'][0]['text'] );
	}

	public function test_unknown_things_are_reported_not_dropped_silently(): void {
		$r     = AvadaConverter::convert( self::PAGE );
		$what  = array_column( $r['gaps'], 'what' );
		$text  = $this->first( $r['tree']['root'], 'text' );
		$found = false;

		foreach ( $what as $line ) {
			if ( str_contains( $line, 'fusion_lottie' ) ) {
				$found = true;
			}
		}

		$this->assertTrue( $found );
		$this->assertContains( 'Shortcode kept as text: [zappoppop]', $what );
		$this->assertNotNull( $text );
		$this->assertSame( 0, $r['dropped'] );
	}

	public function test_global_element_is_converted_in_place(): void {
		$r = AvadaConverter::convert(
			'[fusion_builder_container][fusion_builder_row][fusion_builder_column type="1_1"][fusion_global id="9"][/fusion_builder_column][/fusion_builder_row][/fusion_builder_container]',
			array( 'globals' => array( 9 => '[fusion_title size="3"]From a global[/fusion_title]' ) )
		);
		$h = $this->first( $r['tree']['root'], 'heading' );

		$this->assertSame( 'From a global', $h['content']['text'] );
		$this->assertSame( '3', $h['content']['level'] );
	}

	public function test_hidden_devices_come_from_the_visibility_list(): void {
		$r = AvadaConverter::convert( '[fusion_builder_container hide_on_mobile="medium-visibility,large-visibility"][fusion_builder_row][fusion_builder_column type="1_1"][/fusion_builder_column][/fusion_builder_row][/fusion_builder_container]' );

		$this->assertSame( array( 'mobile' ), $r['tree']['root'][0]['advanced']['hideOn'] );
	}
}
