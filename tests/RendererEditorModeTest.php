<?php
/**
 * Render\Renderer editor mode (only POST /render uses it): data attributes,
 * empty classes, placeholders, dimmed hidden nodes. Front-end output is
 * unchanged.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Render\Renderer;

class RendererEditorModeTest extends WP_UnitTestCase {

	private static function fixture( string $name ): array {
		return json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/' . $name ), true );
	}

	private static function doc( array ...$root ): array {
		return array(
			'version' => 1,
			'root'    => $root,
		);
	}

	public function test_front_end_output_is_unchanged(): void {
		$html = ( new Renderer() )->render( self::fixture( 'basic.json' ) );

		$this->assertSame( \WeeBuilderTests\Html::normalize( trim( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.expected.html' ) ) ), \WeeBuilderTests\Html::normalize( trim( $html ) ) );
		$this->assertStringNotContainsString( 'data-wee-', $html );
		$this->assertStringNotContainsString( 'wee-is-empty', $html );
	}

	public function test_every_node_carries_its_id_and_type(): void {
		$tree = self::fixture( 'basic.json' );
		$out  = ( new Renderer( null, true ) )->render_with_css( $tree );
		$ids  = array();

		\WeeBuilder\Model\Tree::walk(
			( new \WeeBuilder\Model\Tree() )->normalize( $tree ),
			static function ( $node ) use ( &$ids ) {
				$ids[ $node['id'] ] = $node['type'];
			}
		);

		foreach ( $ids as $id => $type ) {
			$this->assertMatchesRegularExpression(
				'/<[a-z0-9]+ [^>]*class="[^"]*\bwee-n-' . preg_quote( $id, '/' ) . '\b[^"]*"[^>]* data-wee-id="' . preg_quote( $id, '/' ) . '" data-wee-type="' . $type . '"/',
				$out['html'],
				"$type $id"
			);
		}
		$this->assertSame( count( $ids ), substr_count( $out['html'], 'data-wee-id=' ) );
		$front_css = ( new Renderer() )->render_with_css( $tree )['css'];
		$this->assertStringContainsString( 'display:none', $front_css, 'the fixture hides nodes' );
		$this->assertSame( preg_replace( '/(?:@media [^{]+\{)?\.wee-n-n_[0-9a-f]{8}\{display:none\}\}?/', '', $front_css ), $out['css'], 'same CSS without the hide rules' );
	}

	public function test_empty_layout_nodes_and_placeholders(): void {
		$tree = self::doc(
			array(
				'id'       => 'n_0000000a',
				'type'     => 'container',
				'children' => array(
					array(
						'id'   => 'n_0000000b',
						'type' => 'column',
					),
					array(
						'id'       => 'n_0000000c',
						'type'     => 'column',
						'children' => array(
							array(
								'id'   => 'n_0000000d',
								'type' => 'image',
							),
						),
					),
				),
			),
			array(
				'id'   => 'n_0000000e',
				'type' => 'container',
			)
		);
		$html = ( new Renderer( null, true ) )->render( $tree );

		$this->assertMatchesRegularExpression( '/class="[^"]*wee-n-n_0000000b wee-is-empty"/', $html );
		$this->assertMatchesRegularExpression( '/class="[^"]*wee-n-n_0000000e wee-is-empty"/', $html );
		$this->assertDoesNotMatchRegularExpression( '/wee-n-n_0000000c wee-is-empty/', $html );
		$this->assertDoesNotMatchRegularExpression( '/wee-n-n_0000000a wee-is-empty/', $html );
		$this->assertStringContainsString( '<div class="wee-placeholder wee-n-n_0000000d" data-wee-id="n_0000000d" data-wee-type="image">Image</div>', $html );

		$front = ( new Renderer() )->render( $tree );
		$this->assertStringNotContainsString( 'n_0000000d', $front, 'an empty image still renders nothing on the front end' );
	}

	public function test_hidden_nodes_are_dimmed_not_removed(): void {
		$tree = self::doc(
			array(
				'id'       => 'n_0000000a',
				'type'     => 'container',
				'advanced' => array( 'hideOn' => array( 'mobile', 'desktop' ) ),
			)
		);
		$editor = ( new Renderer( null, true ) )->render_with_css( $tree );
		$front  = ( new Renderer() )->render_with_css( $tree );

		$this->assertStringContainsString( 'wee-hidden-desktop wee-hidden-mobile', $editor['html'] );
		$this->assertStringNotContainsString( 'display:none', $editor['css'] );
		$this->assertStringContainsString( 'display:none', $front['css'] );
	}
}
