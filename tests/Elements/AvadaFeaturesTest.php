<?php
/**
 * Element settings added for Avada's Builder Elements rows (patches 301-302): Tabs rotation and
 * small-screen modes, Code block line numbers and copy text, Gallery infinite scrolling, Countdown
 * time zone / weeks / heading / link, Progress bar value positions, Social Icons tooltips,
 * Before / After labels, handles, orientation and movement, Counter icon.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class AvadaFeaturesTest extends WP_UnitTestCase {

	private static function render( string $type, array $content = array() ): string {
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
										'id'      => 'n_0000f001',
										'type'    => $type,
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

	private static function image( int $n ): array {
		return array(
			'id'  => 0,
			'url' => 'https://example.test/' . $n . '.jpg',
			'alt' => 'Picture ' . $n,
		);
	}

	public function test_tabs_rotation_and_small_screen_modes(): void {
		$plain = self::render( 'tabs' );
		$this->assertStringContainsString( 'data-wee-tabs data-wee-tabs-mobile="accordion" data-wee-tabs-at="1024">', $plain );
		$this->assertStringNotContainsString( 'data-wee-tabs-autoplay', $plain );

		$html = self::render( 'tabs', array( 'autoplay' => true, 'interval' => 3000, 'mobileMode' => 'carousel', 'mobileAt' => 'small', 'sticky' => true ) );
		$this->assertStringContainsString( 'wee-tabs--sticky', $html );
		$this->assertStringContainsString( 'data-wee-tabs-mobile="carousel" data-wee-tabs-at="640" data-wee-tabs-autoplay="3000" style="--wee-tabs-interval:3000ms"', $html );

		$this->assertStringContainsString( 'data-wee-tabs-mobile="accordion"', self::render( 'tabs', array( 'mobileMode' => 'bogus' ) ), 'unknown mode: accordion' );
		$this->assertStringContainsString( 'data-wee-tabs-autoplay="20000"', self::render( 'tabs', array( 'autoplay' => true, 'interval' => 99999 ) ), 'interval is capped' );
	}

	public function test_code_block_line_numbers_and_copy_text(): void {
		$html = self::render( 'code-block', array( 'code' => "a < b\nsecond", 'lineNumbers' => true, 'copyText' => 'Copy to Clipboard' ) );

		$this->assertStringContainsString( 'wee-code--lines', $html );
		$this->assertStringContainsString( '<code><span class="wee-code__line">a &lt; b</span>' . "\n" . '<span class="wee-code__line">second</span></code>', $html );
		$this->assertStringContainsString( 'data-label="Copy to Clipboard"', $html );
		$this->assertStringContainsString( '>Copy to Clipboard</button>', $html );

		$plain = self::render( 'code-block', array( 'code' => "x\ny" ) );
		$this->assertStringNotContainsString( 'wee-code__line', $plain );
		$this->assertStringContainsString( '>Copy</button>', $plain );
	}

	public function test_gallery_infinite_scrolling_marks_the_button(): void {
		$items = array( array( 'image' => self::image( 1 ) ), array( 'image' => self::image( 2 ) ), array( 'image' => self::image( 3 ) ) );

		$this->assertStringContainsString( 'wee-gallery__more" data-wee-infinite onclick', self::render( 'gallery', array( 'items' => $items, 'limit' => 1, 'pagination' => 'infinite' ) ) );
		$this->assertStringNotContainsString( 'data-wee-infinite', self::render( 'gallery', array( 'items' => $items, 'limit' => 1 ) ) );
	}

	public function test_countdown_time_zone_weeks_heading_and_link(): void {
		$target = gmdate( 'Y-m-d H:i', time() + 20 * DAY_IN_SECONDS + 2 * HOUR_IN_SECONDS );
		$html   = self::render(
			'countdown',
			array(
				'target'     => $target,
				'timezone'   => 'user',
				'weeks'      => true,
				'heading'    => 'Sale <b>ends</b>',
				'subheading' => 'Hurry',
				'linkText'   => 'Shop now',
				'link'       => array( 'url' => 'https://example.test/shop', 'target' => '_blank', 'rel' => '' ),
			)
		);

		$this->assertStringContainsString( 'data-wee-countdown-local="' . str_replace( ' ', 'T', $target ) . '"', $html );
		$this->assertStringContainsString( 'data-wee-cd="weeks">02<', $html );
		$this->assertStringContainsString( 'data-wee-cd="days">06<', $html );
		$this->assertStringContainsString( '<h3 class="wee-countdown__heading">Sale ends</h3>', $html );
		$this->assertStringContainsString( '<p class="wee-countdown__subheading">Hurry</p>', $html );
		$this->assertMatchesRegularExpression( '#<a class="wee-countdown__link" href="https://example.test/shop" target="_blank"[^>]*>Shop now</a>#', $html );
		$this->assertStringContainsString( 'wee-countdown--has-head', $html );

		$plain = self::render( 'countdown', array( 'target' => $target ) );
		$this->assertStringNotContainsString( 'data-wee-countdown-local', $plain );
		$this->assertStringNotContainsString( 'data-wee-cd="weeks"', $plain );
		$this->assertStringContainsString( '<div class="wee-countdown__units">', $plain );
		$this->assertStringNotContainsString( 'wee-countdown__link', self::render( 'countdown', array( 'target' => $target, 'link' => array( 'url' => 'https://example.test/', 'target' => '', 'rel' => '' ) ) ), 'no link without link text' );
	}

	public function test_progress_bar_value_and_maximum_positions(): void {
		$above = self::render( 'progress-bar', array( 'value' => 40, 'showMax' => true, 'maxPos' => 'above' ) );
		$this->assertStringContainsString( '<span class="wee-progress__nums"><span class="wee-progress__value wee-progress__value--above">40%</span><span class="wee-progress__max wee-progress__max--above" aria-hidden="true">100%</span></span>', $above );

		$on = self::render( 'progress-bar', array( 'value' => 40, 'valuePos' => 'on', 'showMax' => true, 'maxPos' => 'on' ) );
		$this->assertStringContainsString( 'wee-progress--onbar', $on );
		$this->assertStringContainsString( 'style="width:40%"><span class="wee-progress__value wee-progress__value--on">40%</span></div><span class="wee-progress__max wee-progress__max--on"', $on );

		$below = self::render( 'progress-bar', array( 'value' => 40, 'valuePos' => 'below' ) );
		$this->assertStringContainsString( '<div class="wee-progress__below" style="--wee-progress:40%"><span class="wee-progress__value wee-progress__value--below">40%</span></div>', $below );

		$this->assertStringNotContainsString( 'wee-progress__max', self::render( 'progress-bar', array( 'value' => 40 ) ), 'no maximum value unless asked' );
	}

	public function test_social_icons_tooltip(): void {
		$items = array( array( 'network' => 'facebook', 'url' => 'https://facebook.test/x', 'label' => '' ) );

		$this->assertStringContainsString( '<ul class="wee-social-icons wee-social-icons--tip-top', self::render( 'social-icons', array( 'items' => $items, 'tooltip' => 'top' ) ) );
		$this->assertStringNotContainsString( '--tip-', self::render( 'social-icons', array( 'items' => $items ) ) );
	}

	public function test_before_after_labels_handle_orientation_and_movement(): void {
		$html = self::render( 'before-after', array( 'before' => self::image( 1 ), 'after' => self::image( 2 ), 'labelBefore' => 'Old', 'labelAfter' => 'New', 'handle' => 'square', 'orientation' => 'vertical', 'movement' => 'hover', 'labelHover' => 'individual' ) );

		$this->assertStringContainsString( 'wee-ba wee-ba--vertical wee-ba--handle-square wee-ba--move-hover wee-ba--labels-image-centered wee-ba--hover-individual', $html );
		$this->assertStringContainsString( 'data-wee-ba-move="hover" data-wee-ba-orient="vertical"', $html );
		$this->assertStringContainsString( '<span class="wee-ba__handle"><svg', $html );
		$this->assertStringContainsString( '<span class="wee-ba__label wee-ba__label--before">Old</span><span class="wee-ba__label wee-ba__label--after">New</span>', $html );

		$out = self::render( 'before-after', array( 'before' => self::image( 1 ), 'after' => self::image( 2 ), 'labelBefore' => 'Old', 'labelPlacement' => 'out-image-up-down', 'handle' => 'circle' ) );
		$this->assertStringContainsString( '<div class="wee-ba-wrap wee-ba-wrap--horizontal wee-n-n_0000f001"><span class="wee-ba__label wee-ba__label--before">Old</span><div class="wee-ba ', $out );
		$this->assertStringContainsString( '<span class="wee-ba__handle"></span>', $out, 'single circle: no arrows' );

		$plain = self::render( 'before-after', array( 'before' => self::image( 1 ), 'after' => self::image( 2 ) ) );
		$this->assertStringContainsString( 'wee-ba--horizontal wee-ba--handle-default wee-ba--move-drag-click', $plain );
		$this->assertStringNotContainsString( 'wee-ba__label', $plain );
	}

	public function test_counter_icon(): void {
		$this->assertStringContainsString( '<div class="wee-counter__value"><span class="wee-counter__icon" aria-hidden="true"><svg', self::render( 'counter', array( 'icon' => 'star' ) ) );
		$this->assertStringNotContainsString( 'wee-counter__icon', self::render( 'counter' ) );
	}
}
