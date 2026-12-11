<?php
/**
 * Render\Renderer: golden HTML, escaping, per-node CSS and hide rules.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class RendererTest extends WP_UnitTestCase {

	private static function basic(): array {
		return json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.json' ), true );
	}

	public function test_basic_document_matches_the_golden_html(): void {
		$expected = rtrim( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.expected.html' ), "\n" );

		$this->assertSame( \WeeBuilderTests\Html::normalize( $expected ), \WeeBuilderTests\Html::normalize( ( new Renderer() )->render( self::basic() ) ) );
	}

	public function test_basic_document_css(): void {
		$css = ( new Renderer() )->render_with_css( self::basic() )['css'];

		$this->assertStringContainsString( '.wee-n-n_1a2b3c4d{column-gap:16px;row-gap:24px}.wee-n-n_1a2b3c4d{padding:40px 20px 40px 20px;background-color:#f5f5f5}', $css );
		$this->assertStringContainsString( '.wee-n-n_000000c1{flex:0 0 calc(100% * 2 / 3 - 16px * 1 / 3)}@media (max-width:767px){.wee-n-n_000000c1{flex:0 0 100%}}', $css );
		$this->assertStringContainsString( '.wee-n-n_000000c2{flex:0 0 calc(100% * 1 / 3 - 16px * 2 / 3);row-gap:12px}@media (max-width:1024px){.wee-n-n_000000c2{flex:0 0 calc(100% * 1 / 2 - 16px * 1 / 2)}}@media (max-width:767px){.wee-n-n_000000c2{flex:0 0 100%}}', $css );
		$this->assertStringContainsString( '.wee-n-n_000000c3{flex:0 0 calc(100% * 1 / 2)}', $css );
		$this->assertStringContainsString( '@media (max-width:767px){.wee-n-n_1a2b3c4d{padding:16px}}', $css );
		$this->assertStringContainsString( '.wee-n-n_00000006{color:#f5a623;font-size:32px}', $css );
		$this->assertStringContainsString( '@media (max-width:767px){.wee-n-n_00000006{display:none}}', $css );
		$this->assertStringContainsString( '@media (min-width:1025px){.wee-n-n_00000008{display:none}}@media (min-width:768px) and (max-width:1024px){.wee-n-n_00000008{display:none}}', $css );
		$this->assertStringNotContainsString( '<', $css );
	}

	public function test_script_is_neutralised_everywhere(): void {
		$xss  = '<script>alert(1)</script>';
		$tree = array(
			'version' => 1,
			'root'    => array(
				array(
					'type'     => 'container',
					'content'  => array( 'tag' => 'script' ),
					'children' => array(
						array( 'type' => 'heading', 'content' => array( 'text' => $xss . '"><img src=x onerror=alert(1)>', 'level' => '1"><script>' ) ),
						array( 'type' => 'text', 'content' => array( 'html' => 'ok ' . $xss . '<a href="javascript:alert(1)">l</a>' ) ),
						array( 'type' => 'button', 'content' => array( 'text' => $xss, 'url' => 'javascript:alert(1)' ) ),
						array( 'type' => 'image', 'content' => array( 'image' => array( 'url' => 'https://example.com/a.jpg', 'alt' => '"' . $xss ) ) ),
					),
					'advanced' => array( 'cssId' => '"><script>', 'cssClass' => '"><script>' ),
				),
			),
		);

		$html = ( new Renderer() )->render( $tree );

		$this->assertStringNotContainsString( '<script', $html );
		$this->assertStringNotContainsString( 'javascript:', $html );
		$this->assertStringNotContainsString( '<img src=x', $html );
		$this->assertStringStartsWith( '<div class="wee-container', $html );
		$this->assertStringContainsString( '<h2 class="wee-heading', $html );
	}

	public function test_elements_escape_raw_values(): void {
		$heading = WeeBuilder\Elements\Registry::instance()->get( 'heading' );

		$this->assertSame(
			'<h3 class="wee-heading"></h3>', // Rich text: the script tag is dropped together with its contents.
			$heading->render( array( 'content' => array( 'text' => '<script>alert(1)</script>', 'level' => '3' ) ), '' )
		);
	}

	/**
	 * Frontend rendering checklist: exact widths at gap 20 and 0, mobile stacking.
	 *
	 * @return array<string,array{0:string,1:int}>
	 */
	public static function presets_to_check(): array {
		$out = array();

		foreach ( array( '1_1', '1_2-1_2', '1_3-1_3-1_3', '2_3-1_3', '1_4-1_4-1_4-1_4', '1_5-1_5-1_5-1_5-1_5' ) as $key ) {
			foreach ( array( 20, 0 ) as $gap ) {
				$out[ "$key gap $gap" ] = array( $key, $gap );
			}
		}

		return $out;
	}

	/**
	 * @dataProvider presets_to_check
	 */
	public function test_preset_rows_render_with_exact_widths( string $key, int $gap ): void {
		$i                    = 0;
		$container            = WeeBuilder\Model\LayoutPresets::build(
			$key,
			static function () use ( &$i ): string {
				return sprintf( 'n_%08x', 0xf00 + ++$i );
			}
		);
		$container['content'] = array( 'columnGap' => $gap );

		$out = ( new Renderer() )->render_with_css( array( 'version' => 1, 'root' => array( $container ) ) );

		$this->assertStringContainsString( '.wee-n-n_00000f01{column-gap:' . $gap . 'px;row-gap:20px}', $out['css'] );
		$this->assertSame( count( $container['children'] ), substr_count( $out['html'], '<div class="wee-column ' ) );

		foreach ( $container['children'] as $column ) {
			$selector = '.wee-n-' . $column['id'];
			$basis    = WeeBuilder\Style\ColumnCss::basis( $column['content']['width'], $gap );

			$this->assertStringContainsString( $selector . '{flex:0 0 ' . $basis . '}', $out['css'] );
			$this->assertStringNotContainsString( '@media (max-width:1024px){' . $selector, $out['css'] );
			if ( '1_1' !== $key ) {
				$this->assertStringContainsString( '@media (max-width:767px){' . $selector . '{flex:0 0 100%}}', $out['css'] );
			}
		}
	}

	public function test_nested_fixture(): void {
		$doc = json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/nested.json' ), true );
		$out = ( new Renderer() )->render_with_css( $doc );

		$this->assertStringContainsString( '<div class="wee-container wee-container--full wee-n-n_00000a03"><div class="wee-column wee-column--w-1_2 wee-n-n_00000a04"><h3 class="wee-heading wee-n-n_00000a05">Nested heading</h3></div>', $out['html'] );
		$this->assertStringContainsString( '.wee-n-n_00000a04{flex:0 0 calc(100% * 1 / 2 - 10px * 1 / 2)}', $out['css'] );
	}

	public function test_node_class_id_and_extra_classes(): void {
		$tree = array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => 'n_000000a1',
					'type'     => 'container',
					'advanced' => array( 'cssId' => 'hero', 'cssClass' => 'big blue', 'hideOn' => array( 'tablet' ) ),
					'children' => array(
						array(
							'id'       => 'n_000000a2',
							'type'     => 'column',
							'content'  => array( 'width' => '1_2' ),
							'children' => array( array( 'id' => 'n_000000a4', 'type' => 'divider' ) ),
						),
					),
				),
			),
		);

		$out = ( new Renderer() )->render_with_css( $tree );

		$this->assertSame( '<div class="wee-container wee-container--boxed wee-n-n_000000a1 big blue" id="hero"><div class="wee-column wee-column--w-1_2 wee-n-n_000000a2"><hr class="wee-divider wee-n-n_000000a4"></div></div>', $out['html'] );
		// Children's CSS comes first (they render first); per node: layout CSS, own style, hide rules.
		$this->assertSame(
			'.wee-n-n_000000a2{flex:0 0 calc(100% * 1 / 2 - 20px * 1 / 2)}@media (max-width:767px){.wee-n-n_000000a2{flex:0 0 100%}}'
			. '.wee-n-n_000000a1{column-gap:20px;row-gap:20px}@media (min-width:768px) and (max-width:1024px){.wee-n-n_000000a1{display:none}}',
			$out['css']
		);
		$this->assertSame( '.wee-n-n_000000a1', Renderer::selector( 'n_000000a1' ) );
	}
}
