<?php
/**
 * Divider with an icon in the middle (Avada separator icon), and the
 * wee_builder_render_children filter.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class DividerIconTest extends WP_UnitTestCase {

	private static function doc( array $children ): array {
		return array(
			'version' => 1,
			'root'    => array(
				array(
					'type'     => 'container',
					'children' => array(
						array(
							'type'     => 'column',
							'children' => $children,
						),
					),
				),
			),
		);
	}

	public function test_divider_without_an_icon_stays_a_rule(): void {
		$html = ( new Renderer() )->render( self::doc( array( array( 'type' => 'divider' ) ) ) );

		$this->assertMatchesRegularExpression( '/<hr class="wee-divider wee-n-[^"]*"/', $html );
		$this->assertStringNotContainsString( 'wee-divider__icon', $html );
	}

	public function test_divider_with_an_icon_has_two_lines_around_it(): void {
		$html = ( new Renderer() )->render( self::doc( array( array( 'type' => 'divider', 'content' => array( 'icon' => 'star' ) ) ) ) );

		$this->assertMatchesRegularExpression( '/<div class="wee-divider-wrap wee-n-[^"]*"[^>]* role="separator"/', $html );
		$this->assertSame( 2, substr_count( $html, '<span class="wee-divider" aria-hidden="true"></span>' ) );
		$this->assertStringContainsString( '<span class="wee-divider__icon" aria-hidden="true"><svg', $html );
	}

	public function test_an_unknown_icon_falls_back_to_the_rule(): void {
		$html = ( new Renderer() )->render( self::doc( array( array( 'type' => 'divider', 'content' => array( 'icon' => 'no-such-icon' ) ) ) ) );

		$this->assertStringContainsString( '<hr class="wee-divider', $html );
	}

	public function test_children_filter_can_change_the_order_but_not_the_document(): void {
		$doc  = self::doc( array( array( 'type' => 'heading', 'content' => array( 'text' => 'First' ) ), array( 'type' => 'heading', 'content' => array( 'text' => 'Second' ) ) ) );
		$flip = static function ( $kids, $node ) {
			return 'column' === ( $node['type'] ?? '' ) ? array_reverse( $kids ) : $kids;
		};

		add_filter( 'wee_builder_render_children', $flip, 10, 2 );
		$html = ( new Renderer() )->render( $doc );
		remove_filter( 'wee_builder_render_children', $flip, 10 );

		$this->assertLessThan( strpos( $html, 'First' ), strpos( $html, 'Second' ) );
		$this->assertSame( 'First', $doc['root'][0]['children'][0]['children'][0]['content']['text'] );

		$plain = ( new Renderer() )->render( $doc );
		$this->assertLessThan( strpos( $plain, 'Second' ), strpos( $plain, 'First' ) );
	}
}
