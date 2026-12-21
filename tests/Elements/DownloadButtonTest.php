<?php
/**
 * DownloadButtonTest (patch 352).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class DownloadButtonTest extends WP_UnitTestCase {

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
										'id'      => 'n_0000e352',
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

	public function test_renders_generic_link_and_os_links(): void {
		$html = self::render( 'download-button', array( 'fallbackUrl' => '/download', 'macUrl' => 'https://example.com/mac.dmg', 'winUrl' => 'https://example.com/win.exe', 'linuxUrl' => 'https://example.com/l.AppImage' ) );
		$this->assertStringContainsString( 'data-wee-dl', $html );
		$this->assertStringContainsString( 'href="/download"', $html );
		$this->assertStringContainsString( 'data-mac="https://example.com/mac.dmg"', $html );
		$this->assertStringContainsString( 'data-win="https://example.com/win.exe"', $html );
		$this->assertStringContainsString( 'data-linux="https://example.com/l.AppImage"', $html );
		$this->assertStringContainsString( '<span class="wee-dl__t">Download</span>', $html );
		$this->assertStringContainsString( 'data-label="Download for {os}"', $html );
	}

	public function test_unsafe_urls_are_dropped(): void {
		$html = self::render( 'download-button', array( 'fallbackUrl' => 'javascript:alert(1)', 'macUrl' => 'javascript:alert(2)', 'winUrl' => 'data:text/html,x' ) );
		$this->assertStringNotContainsString( 'javascript:', $html );
		$this->assertStringNotContainsString( 'data:text', $html );
		$this->assertStringNotContainsString( 'data-mac', $html );
		$this->assertStringNotContainsString( 'data-win', $html );
	}

	public function test_labels_are_escaped(): void {
		$html = self::render( 'download-button', array( 'fallbackLabel' => 'Get <b>it</b>', 'label' => '"><script>x</script> {os}' ) );
		$this->assertStringNotContainsString( '<b>it</b>', $html );
		$this->assertStringNotContainsString( '<script>', $html );
	}
}
