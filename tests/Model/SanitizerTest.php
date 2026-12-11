<?php
/**
 * Model\Sanitizer: field types, style whitelist, advanced settings.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Model\Sanitizer;
use WeeBuilder\Style\Compiler;

class SanitizerTest extends WP_UnitTestCase {

	private Sanitizer $s;

	public function set_up(): void {
		parent::set_up();
		$this->s = new Sanitizer();
	}

	public function test_text_and_textarea(): void {
		$this->assertSame( 'a b', $this->s->field( array( 'type' => 'text' ), "a <b>b</b>\n" ) );
		$this->assertSame( 'd', $this->s->field( array( 'type' => 'text' ), array( 1 ), 'd' ) );
		$this->assertStringNotContainsString( '<script', (string) $this->s->field( array( 'type' => 'text' ), '<script>alert(1)</script>x' ) );
		$this->assertSame( "a\nb", $this->s->field( array( 'type' => 'textarea' ), "a\n<i>b</i>" ) );
	}

	public function test_richtext_keeps_only_the_inline_allow_list(): void {
		$out = $this->s->field(
			array( 'type' => 'richtext' ),
			'Hi <strong>x</strong> <em>y</em> <span class="k" style="color:red">z</span><br><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)" onclick="x()">l</a><a href="https://example.com/" target="_blank" rel="nofollow">ok</a><div>d</div>'
		);

		$this->assertStringContainsString( '<strong>x</strong>', $out );
		$this->assertStringContainsString( '<em>y</em>', $out );
		$this->assertStringContainsString( '<span class="k">z</span>', $out );
		$this->assertStringContainsString( '<a href="https://example.com/" rel="nofollow" target="_blank">ok</a>', \WeeBuilderTests\Html::normalize( $out ) );
		foreach ( array( '<script', '<img', 'onerror', 'onclick', 'javascript:', 'style=', '<div' ) as $bad ) {
			$this->assertStringNotContainsString( $bad, $out );
		}
	}

	public function test_select_toggle_number(): void {
		$select = array(
			'type'    => 'select',
			'options' => array( '1' => 'H1', '2' => 'H2' ),
		);
		$this->assertSame( '2', $this->s->field( $select, '2', '1' ) );
		$this->assertSame( '2', $this->s->field( $select, 2, '1' ) );
		$this->assertSame( '1', $this->s->field( $select, '9', '1' ) );

		$this->assertTrue( $this->s->field( array( 'type' => 'toggle' ), '1' ) );
		$this->assertFalse( $this->s->field( array( 'type' => 'toggle' ), 0 ) );
		$this->assertFalse( $this->s->field( array( 'type' => 'toggle' ), 'yes', false ) );

		$number = array( 'type' => 'number', 'min' => 8, 'max' => 512, 'step' => 1 );
		$this->assertSame( 30, $this->s->field( $number, '30' ) );
		$this->assertSame( 512, $this->s->field( $number, 9999 ) );
		$this->assertSame( 8, $this->s->field( $number, 1 ) );
		$this->assertSame( 24, $this->s->field( $number, 'x', 24 ) );
	}

	/**
	 * @dataProvider bad_urls
	 */
	public function test_url_rejects_dangerous_schemes( string $url ): void {
		$this->assertSame( '', $this->s->field( array( 'type' => 'url' ), $url, 'default' ) );
	}

	public static function bad_urls(): array {
		return array(
			array( 'javascript:alert(1)' ),
			array( 'JaVaScRiPt:alert(1)' ),
			array( 'java&#x09;script:alert(1)' ),
			array( '&#106;avascript:alert(1)' ),
			array( 'javascript&colon;alert(1)' ),
			array( '%6Aavascript:alert(1)' ),
			array( '%2526%2523106;avascript:alert(1)' ),
			array( 'data:text/html,<script>alert(1)</script>' ),
			array( 'vbscript:msgbox(1)' ),
			array( "\u{FF4A}avascript:alert(1)" ),
			array( "java\u{200B}script:alert(1)" ),
		);
	}

	public function test_url_image_icon_color_link(): void {
		$this->assertSame( '/about', $this->s->field( array( 'type' => 'url' ), '/about' ) );
		$this->assertSame(
			array( 'id' => 7, 'url' => '', 'alt' => 'A cat' ),
			$this->s->field( array( 'type' => 'image' ), array( 'id' => '7', 'url' => 'javascript:x', 'alt' => '<b>A</b> cat' ) )
		);
		$this->assertSame( 'star', $this->s->field( array( 'type' => 'icon' ), 'star', 'x' ) );
		$this->assertSame( 'check', $this->s->field( array( 'type' => 'icon' ), '<svg>', 'check' ) );
		$this->assertSame( 'var(--wee-primary)', $this->s->field( array( 'type' => 'color' ), 'var(--wee-primary)' ) );
		$this->assertSame( 'D', $this->s->field( array( 'type' => 'color' ), 'red;}body{', 'D' ) );
		$this->assertSame(
			array( 'url' => '', 'target' => '', 'rel' => 'nofollow ugc' ),
			$this->s->field( array( 'type' => 'link' ), array( 'url' => 'javascript:x', 'target' => '_top', 'rel' => 'NoFollow evil ugc' ) )
		);
	}

	public function test_style_keeps_only_what_the_compiler_accepts(): void {
		$style = $this->s->style(
			array(
				'desktop' => array(
					'color'           => 'red',
					'font-size'       => '1px',
					'fontSize'        => ' 20px ',
					'backgroundColor' => 'url(x)',
					'width'           => 1.5,
					'padding'         => array( 'top' => '1px', 'left' => 'x;y' ),
					'minHeight'       => '</style><script>',
				),
				'tablet'  => array( 'textAlign' => 'center' ),
				'wide'    => array( 'color' => 'red' ),
			)
		);

		$this->assertSame(
			array(
				'desktop' => array( 'color' => 'red', 'fontSize' => '20px', 'padding' => array( 'top' => '1px' ) ),
				'tablet'  => array( 'textAlign' => 'center' ),
			),
			$style
		);
		$this->assertSame( '.x{padding-top:1px;color:red;font-size:20px}@media (max-width:1024px){.x{text-align:center}}', Compiler::compile( '.x', $style ) );
	}

	public function test_advanced(): void {
		$this->assertSame(
			array( 'hideOn' => array( 'desktop', 'mobile' ), 'cssId' => 'myidx', 'cssClass' => 'a bc d' ),
			$this->s->advanced( array( 'hideOn' => array( 'mobile', 'desktop', 'tv' ), 'cssId' => 'my id<x>"', 'cssClass' => ' a  b<c> a "d" ' ) )
		);
		$this->assertSame( array( 'hideOn' => array(), 'cssId' => '', 'cssClass' => '' ), $this->s->advanced( 'x' ) );
	}

	public function test_layers_off_keeps_safe_hidden_layers_only(): void {
		$raw = array(
			'desktop:boxShadow' => array(
				array( 'i' => 0, 'v' => '1px 1px 0px 0px #000' ),
				array( 'i' => 1, 'v' => 'url(x) 0 0' ),
				array( 'i' => 2, 'v' => '0 0 1px red; color:red' ),
				array( 'i' => 3, 'v' => 'rgba(0,0,0,.2' ),
				array( 'i' => -1, 'v' => '1px 1px #000' ),
				array( 'i' => '2', 'v' => '1px 1px #000' ),
				'junk',
			),
			'bad key'           => array( array( 'i' => 0, 'v' => '1px' ) ),
			'tablet:filter'     => array( array( 'i' => 0, 'v' => 'url(x)' ) ),
		);
		$this->assertSame(
			array( 'desktop:boxShadow' => array( array( 'i' => 0, 'v' => '1px 1px 0px 0px #000' ) ) ),
			Sanitizer::layers_off( $raw )
		);
		$this->assertSame( array(), Sanitizer::layers_off( 'x' ) );

		$adv = $this->s->advanced( array( 'layersOff' => array( 'desktop:filter' => array( array( 'i' => 0, 'v' => 'blur(4px)' ) ) ) ) );
		$this->assertSame( array( 'desktop:filter' => array( array( 'i' => 0, 'v' => 'blur(4px)' ) ) ), $adv['layersOff'] );
		$this->assertArrayNotHasKey( 'layersOff', $this->s->advanced( array( 'layersOff' => array( 'x' => 1 ) ) ) );
	}

	public function test_layers_off_keeps_vetted_urls_for_background_image_only(): void {
		$raw = array(
			'desktop:backgroundImage' => array(
				array( 'i' => 0, 'v' => 'url(/uploads/a.jpg)' ),
				array( 'i' => 1, 'v' => 'url(https://example.com/b.png)' ),
				array( 'i' => 2, 'v' => 'url(javascript:alert(1))' ),
				array( 'i' => 3, 'v' => 'url("/q.png")' ),
				array( 'i' => 4, 'v' => 'linear-gradient(90deg, #000 20%, #fff)' ),
				array( 'i' => 5, 'v' => 'none' ),
			),
			'desktop:filter'          => array( array( 'i' => 0, 'v' => 'url(/uploads/a.jpg)' ) ),
		);
		$this->assertSame(
			array(
				'desktop:backgroundImage' => array(
					array( 'i' => 0, 'v' => 'url(/uploads/a.jpg)' ),
					array( 'i' => 1, 'v' => 'url(https://example.com/b.png)' ),
					array( 'i' => 4, 'v' => 'linear-gradient(90deg, #000 20%, #fff)' ),
					array( 'i' => 5, 'v' => 'none' ),
				),
			),
			Sanitizer::layers_off( $raw )
		);
	}
}
