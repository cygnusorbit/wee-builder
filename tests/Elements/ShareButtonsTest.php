<?php
/**
 * Share buttons (patch 345): Reddit and Bluesky are opt-in; the original networks keep working.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class ShareButtonsTest extends WP_UnitTestCase {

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
										'id'      => 'n_0000e002',
										'type'    => 'share-buttons',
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

	public function test_new_networks_are_off_by_default(): void {
		$html = self::render( array() );
		$this->assertStringContainsString( 'wee-share__btn--x', $html );
		$this->assertStringNotContainsString( 'wee-share__btn--reddit', $html );
		$this->assertStringNotContainsString( 'wee-share__btn--bluesky', $html );
	}

	public function test_reddit_and_bluesky_render_when_enabled(): void {
		$html = self::render( array( 'reddit' => true, 'bluesky' => true ) );
		$this->assertStringContainsString( 'https://www.reddit.com/submit?url=', $html );
		$this->assertStringContainsString( 'https://bsky.app/intent/compose?text=', $html );
		$this->assertStringContainsString( 'data-wee-copy-url', $html );
	}
}
