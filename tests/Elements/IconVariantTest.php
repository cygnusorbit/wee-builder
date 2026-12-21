<?php
/**
 * Icon variants (patch 833): outline stays the default markup, solid and duotone add a modifier class.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class IconVariantTest extends WP_UnitTestCase {

	private static function html( array $content ): string {
		$doc = array(
			'version' => 1,
			'root'    => array(
				array(
					'type'     => 'container',
					'children' => array(
						array(
							'type'     => 'column',
							'children' => array( array( 'type' => 'icon', 'content' => $content ) ),
						),
					),
				),
			),
		);

		return ( new Renderer() )->render( $doc );
	}

	public function test_default_icon_has_no_variant_class(): void {
		$html = self::html( array( 'slug' => 'star' ) );

		$this->assertMatchesRegularExpression( '/<span class="wee-icon wee-n-[^"]*"/', $html );
		$this->assertStringNotContainsString( 'wee-icon--', $html );
	}

	public function test_solid_and_duotone_add_a_modifier_class(): void {
		$this->assertStringContainsString( 'wee-icon wee-icon--solid', self::html( array( 'slug' => 'star', 'variant' => 'solid' ) ) );
		$this->assertStringContainsString( 'wee-icon wee-icon--duotone', self::html( array( 'slug' => 'star', 'variant' => 'duotone' ) ) );
	}

	public function test_an_unknown_variant_falls_back_to_outline(): void {
		$this->assertStringNotContainsString( 'wee-icon--', self::html( array( 'slug' => 'star', 'variant' => 'neon' ) ) );
	}
}
