<?php
/**
 * Elements\Core\Column: schema, defaults, rendering and its CSS.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Sanitizer;
use WeeBuilder\Render\Renderer;
use WeeBuilder\Style\ColumnCss;

class ColumnTest extends WP_UnitTestCase {

	private function column(): Element {
		return Registry::instance()->get( 'column' );
	}

	public function test_column_describes_itself(): void {
		$column = $this->column();

		$this->assertInstanceOf( WeeBuilder\Elements\Core\Column::class, $column );
		$this->assertSame( 'column', $column->type() );
		$this->assertSame( 'Column', $column->label() );
		$this->assertSame( 'layout', $column->category() );
		$this->assertSame( array( Element::ANY ), $column->allowed_children() );
		$this->assertTrue( $column->explicit_parent_only() );
		$this->assertSame( array( 'width', 'widthTablet', 'widthMobile', 'tag', 'link', 'verticalAlign', 'spacing' ), array_column( $column->schema(), 'key' ) );
		$this->assertSame(
			array( 'width' => '1_1', 'widthTablet' => '', 'widthMobile' => '', 'tag' => 'div', 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ), 'verticalAlign' => 'start', 'spacing' => 0 ),
			$column->defaults()
		);
		$this->assertSame( ColumnCss::WIDTHS, array_keys( $column->schema()[0]['options'] ) );
		$this->assertSame( array( '1_1', '1_2', '1_3', '2_3', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_6', '5_6' ), ColumnCss::WIDTHS );
	}

	public function test_render(): void {
		$column = $this->column();

		$this->assertSame( '<div class="wee-column wee-column--w-1_1"><p>x</p></div>', $column->render( array( 'content' => array() ), '<p>x</p>' ) );
		$this->assertSame( '<div class="wee-column wee-column--w-1_3 wee-column--va-center"></div>', $column->render( array( 'content' => array( 'width' => '1_3', 'verticalAlign' => 'center' ) ), '' ) );
		$this->assertSame( '<div class="wee-column wee-column--w-1_1"></div>', $column->render( array( 'content' => array( 'width' => '"><script>', 'verticalAlign' => '" x="' ) ), '' ) );
	}

	public function test_content_is_sanitized(): void {
		$content = ( new Sanitizer() )->content( $this->column(), array( 'width' => '7_8', 'widthTablet' => '1_2', 'widthMobile' => 'x', 'tag' => 'section', 'verticalAlign' => 'middle', 'spacing' => '999' ) );

		$this->assertSame( array( 'width' => '1_1', 'widthTablet' => '1_2', 'widthMobile' => '', 'tag' => 'section', 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ), 'verticalAlign' => 'start', 'spacing' => 200 ), $content );
	}

	public function test_width_css_uses_the_parent_gap(): void {
		$tree = array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => 'n_0000c0a1',
					'type'     => 'container',
					'content'  => array( 'columnGap' => 30 ),
					'children' => array(
						array( 'id' => 'n_0000c0a2', 'type' => 'column', 'content' => array( 'width' => '1_3', 'spacing' => 10 ) ),
						array( 'id' => 'n_0000c0a3', 'type' => 'column', 'content' => array( 'width' => '2_3', 'widthTablet' => '1_1', 'widthMobile' => '1_2' ) ),
					),
				),
			),
		);

		$out = ( new Renderer() )->render_with_css( $tree );

		$this->assertStringContainsString( '<div class="wee-container wee-container--boxed wee-n-n_0000c0a1"><div class="wee-column wee-column--w-1_3 wee-n-n_0000c0a2"></div><div class="wee-column wee-column--w-2_3 wee-n-n_0000c0a3"></div></div>', $out['html'] );
		$this->assertStringContainsString( '.wee-n-n_0000c0a2{flex:0 0 calc(100% * 1 / 3 - 30px * 2 / 3);row-gap:10px}@media (max-width:767px){.wee-n-n_0000c0a2{flex:0 0 100%}}', $out['css'] );
		$this->assertStringContainsString( '.wee-n-n_0000c0a3{flex:0 0 calc(100% * 2 / 3 - 30px * 1 / 3)}@media (max-width:1024px){.wee-n-n_0000c0a3{flex:0 0 100%}}@media (max-width:767px){.wee-n-n_0000c0a3{flex:0 0 calc(100% * 1 / 2 - 30px * 1 / 2)}}', $out['css'] );
		$this->assertStringContainsString( '.wee-n-n_0000c0a1{column-gap:30px;row-gap:20px}', $out['css'] );
		$this->assertStringNotContainsString( 'style=', $out['html'] );
	}

	public function test_frontend_css_lays_out_columns(): void {
		$css = (string) file_get_contents( dirname( __DIR__ ) . '/assets/frontend.css' );

		$this->assertStringContainsString( ':where(.wee-container) {', $css );
		$this->assertStringContainsString( 'flex-wrap: wrap;', $css );
		$this->assertStringContainsString( 'max-width: var(--wee-content-width, 1140px);', $css );
		$this->assertStringContainsString( ':where(.wee-container) > :where(.wee-column) {', $css );
	}

	/**
	 * P5: sub-pixel safety lives in frontend.css only, so the PHP/JS column
	 * CSS (and its byte-identical fixture) is unchanged.
	 */
	public function test_columns_have_the_sub_pixel_safety_margin(): void {
		$css = (string) file_get_contents( dirname( __DIR__ ) . '/assets/frontend.css' );

		$this->assertMatchesRegularExpression( '/:where\(\.wee-container\) > :where\(\.wee-column\) \{[^}]*min-width: 0;[^}]*max-width: 100%;[^}]*margin-right: -0\.05px;/', $css );
		$this->assertStringNotContainsString( '0.05px', \WeeBuilder\Style\ColumnCss::css( '.x', array( 'width' => '1_3' ) ) );
	}
}
