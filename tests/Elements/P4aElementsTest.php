<?php
/**
 * P4a elements: image-box, icon-box, counter, social-icons, site-logo and
 * search render escaped markup through Model\Tree / Render\Renderer.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Registry;
use WeeBuilder\Render\Renderer;
use WeeBuilder\Assets;

class P4aElementsTest extends WP_UnitTestCase {

	/**
	 * A one-element document (container > column > element).
	 */
	private static function doc( string $type, array $content = array() ): array {
		return array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => 'n_0000c001',
					'type'     => 'container',
					'children' => array(
						array(
							'id'       => 'n_0000c002',
							'type'     => 'column',
							'children' => array(
								array(
									'id'      => 'n_0000e001',
									'type'    => $type,
									'content' => $content,
								),
							),
						),
					),
				),
			),
		);
	}

	private static function render( string $type, array $content = array() ): string {
		return ( new Renderer() )->render( self::doc( $type, $content ) );
	}

	public function test_all_registered_with_labels_and_icons(): void {
		foreach ( array( 'image-box', 'icon-box', 'counter', 'social-icons', 'site-logo', 'search' ) as $type ) {
			$element = Registry::instance()->get( $type );
			$this->assertNotNull( $element, $type );
			$this->assertNull( $element->allowed_children(), $type );
			$this->assertNotSame( '', $element->label() );
		}
	}

	public function test_image_box(): void {
		$html = self::render(
			'image-box',
			array(
				'image'       => array( 'id' => 0, 'url' => 'https://example.com/a.jpg', 'alt' => 'A "quoted" alt' ),
				'title'       => 'Hello <b>there</b>',
				'description' => "Line one\nLine two",
				'link'        => array( 'url' => 'https://example.com/more', 'target' => '_blank', 'rel' => 'nofollow' ),
				'position'    => 'left',
				'titleTag'    => 'h4',
			)
		);

		$this->assertStringContainsString( '<div class="wee-image-box wee-image-box--left wee-n-n_0000e001">', $html );
		$this->assertStringContainsString( '<figure class="wee-image-box__media"><a href="https://example.com/more" target="_blank" rel="nofollow noopener noreferrer" tabindex="-1" aria-hidden="true"><img class="wee-image-box__img" src="https://example.com/a.jpg" alt="A &quot;quoted&quot; alt" loading="lazy" decoding="async"></a></figure>', $html );
		$this->assertStringContainsString( '<h4 class="wee-image-box__title"><a class="wee-image-box__link" href="https://example.com/more" target="_blank" rel="nofollow noopener noreferrer">Hello there</a></h4>', $html );
		$this->assertStringContainsString( '<p class="wee-image-box__text">Line one<br>Line two</p>', $html );

		$bad = self::render( 'image-box', array( 'position' => 'middle', 'titleTag' => 'script', 'link' => array( 'url' => 'javascript:alert(1)' ) ) );
		$this->assertStringContainsString( 'wee-image-box--top', $bad );
		$this->assertStringContainsString( '<h3 class="wee-image-box__title">Image box title</h3>', $bad );
		$this->assertStringNotContainsString( 'javascript', $bad );
		$this->assertStringNotContainsString( '<figure', $bad, 'no image, no figure' );
	}

	public function test_icon_box(): void {
		$html = self::render( 'icon-box', array( 'icon' => 'heart', 'iconSize' => 64, 'title' => 'Love', 'description' => '<script>x</script>' ) );

		$this->assertStringContainsString( '<div class="wee-icon-box wee-n-n_0000e001"><span class="wee-icon-box__icon" style="font-size:64px"><svg aria-hidden="true"', $html );
		$this->assertStringContainsString( '<h3 class="wee-icon-box__title">Love</h3>', $html );
		$this->assertStringNotContainsString( '<script', $html );

		$fallback = self::render( 'icon-box', array( 'icon' => 'not-an-icon', 'iconSize' => 9999 ) );
		$this->assertStringContainsString( 'style="font-size:256px"><svg', $fallback, 'size clamped' );
		$this->assertStringContainsString( WeeBuilder\Elements\Core\Icon::ICONS['star'], $fallback, 'unknown icon: the default' );
	}

	public function test_counter_prints_the_end_value_and_needs_its_script(): void {
		$renderer = new Renderer();
		$html     = $renderer->render( self::doc( 'counter', array( 'start' => -5, 'end' => '1200', 'duration' => 99999, 'prefix' => 'A&$', 'suffix' => '+', 'title' => 'Clients' ) ) );

		$this->assertStringContainsString( '<span class="wee-counter__prefix">A&amp;$</span><span class="wee-counter__number" data-wee-counter-start="-5" data-wee-counter-end="1200" data-wee-counter-duration="20000">1200</span><span class="wee-counter__suffix">+</span>', $html );
		$this->assertStringContainsString( '<div class="wee-counter__title">Clients</div>', $html );
		$this->assertSame( array( Assets::COUNTER ), $renderer->scripts() );

		$renderer->render( self::doc( 'heading' ) );
		$this->assertSame( array(), $renderer->scripts() );
	}

	public function test_social_icons(): void {
		$html = self::render(
			'social-icons',
			array(
				'items'  => array(
					array( 'network' => 'github', 'url' => 'https://github.com/example', 'label' => '' ),
					array( 'network' => 'email', 'url' => 'me@example.com', 'label' => 'Write "me"' ),
					array( 'network' => 'x', 'url' => 'javascript:alert(1)' ),
				),
				'size'   => 30,
				'newTab' => true,
			)
		);

		$this->assertStringContainsString( '<ul class="wee-social-icons wee-n-n_0000e001">', $html );
		$this->assertStringContainsString( '<a class="wee-social-icons__link wee-social-icons__link--github" href="https://github.com/example" aria-label="GitHub" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true"', $html );
		$this->assertStringContainsString( 'href="mailto:me@example.com" aria-label="Write &quot;me&quot;"><svg', $html, 'mail links stay in the same tab' );
		$this->assertStringContainsString( '<span class="wee-social-icons__link wee-social-icons__link--x" role="img" aria-label="X">', $html, 'an unsafe URL renders no link' );
		$this->assertStringNotContainsString( 'javascript', $html );
		$this->assertStringContainsString( WeeBuilder\Elements\Core\Icon::ICONS['mail'], $html, 'the e-mail glyph reuses the Lucide mail shape' );

		$css = ( new Renderer() )->render_with_css( self::doc( 'social-icons', array( 'size' => 30 ) ) )['css'];
		$this->assertStringContainsString( '.wee-n-n_0000e001{font-size:30px}', $css );

		$this->assertCount( 12, WeeBuilder\Elements\Core\SocialIcons::GLYPHS );
		$this->assertSame( array_keys( WeeBuilder\Elements\Core\SocialIcons::GLYPHS ), array_keys( WeeBuilder\Elements\Core\SocialIcons::networks() ) );
	}

	public function test_site_logo_falls_back_to_the_title(): void {
		update_option( 'blogname', 'My <Site>' );
		remove_theme_mod( 'custom_logo' );

		$html = self::render( 'site-logo', array( 'maxWidth' => 150 ) );
		$this->assertStringContainsString( '<div class="wee-site-logo wee-n-n_0000e001"><a class="wee-site-logo__link" href="' . esc_url( home_url( '/' ) ) . '" rel="home"><span class="wee-site-logo__title">My &lt;Site&gt;</span></a></div>', $html );

		$plain = self::render( 'site-logo', array( 'linkHome' => false ) );
		$this->assertStringNotContainsString( '<a ', $plain );

		$css = ( new Renderer() )->render_with_css( self::doc( 'site-logo', array( 'maxWidth' => 150 ) ) )['css'];
		$this->assertStringContainsString( 'max-width:150px', $css );
	}

	public function test_site_logo_uses_the_custom_logo(): void {
		$logo = self::factory()->attachment->create_upload_object( DIR_TESTDATA . '/images/canola.jpg' );
		set_theme_mod( 'custom_logo', $logo );

		$html = self::render( 'site-logo' );
		$this->assertStringContainsString( 'class="wee-site-logo__img"', $html );
		$this->assertStringContainsString( '<img', $html );

		remove_theme_mod( 'custom_logo' );
	}

	public function test_search_form(): void {
		$html = self::render( 'search', array( 'placeholder' => 'Find "it"', 'buttonText' => 'Go', 'postType' => 'page' ) );

		$this->assertStringContainsString( '<form class="wee-search wee-n-n_0000e001" role="search" method="get" action="' . esc_url( home_url( '/' ) ) . '">', $html );
		$this->assertStringContainsString( '<label class="wee-sr-only" for="wee-search-n_0000e001">', $html );
		$this->assertStringContainsString( 'name="s" value="" placeholder="Find &quot;it&quot;"', $html );
		$this->assertStringContainsString( '<input type="hidden" name="post_type" value="page">', $html );
		$this->assertStringContainsString( '<button class="wee-search__button" type="submit">Go</button>', $html );

		$any = self::render( 'search', array( 'postType' => 'attachment' ) );
		$this->assertStringNotContainsString( 'post_type', $any, 'attachments (and unknown types) are not offered' );
		$this->assertArrayNotHasKey( 'attachment', WeeBuilder\Elements\Core\Search::post_type_options() );
	}

	public function test_no_richtext_or_plain_text_key_on_new_elements(): void {
		// The canvas inline editor takes the first richtext field, or a `text`
		// field of type text, as the editable text of the whole node; the new
		// composite elements must not opt in by accident.
		foreach ( array( 'image-box', 'icon-box', 'counter', 'social-icons', 'site-logo', 'search' ) as $type ) {
			foreach ( Registry::instance()->get( $type )->field_schema() as $field ) {
				$this->assertNotSame( 'richtext', $field['type'], $type );
				$this->assertFalse( 'text' === $field['key'] && 'text' === $field['type'], $type );
			}
		}
	}
}
