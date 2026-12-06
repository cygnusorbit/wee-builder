<?php
/**
 * Deactivating Wee-Builder must leave page text visible.
 *
 * Elements are static blocks: their text is plain HTML in post_content. With
 * every wee/* block unregistered (what a deactivated plugin looks like to
 * WordPress) the saved markup must still render its text.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Blocks\Registry;
use WeeBuilder\Style\BlockStyles;

class DeactivationTest extends WP_UnitTestCase {

	/**
	 * Block types that were registered before the test, by name.
	 *
	 * @var array<string, WP_Block_Type>
	 */
	private array $removed = array();

	public function set_up(): void {
		parent::set_up();

		$registry      = WP_Block_Type_Registry::get_instance();
		$this->removed = array();

		foreach ( $registry->get_all_registered() as $name => $type ) {
			if ( 0 === strpos( (string) $name, 'wee/' ) ) {
				$this->removed[ $name ] = $type;
				unregister_block_type( $name );
			}
		}

		// A deactivated plugin also has no render filter.
		remove_filter( 'render_block', array( BlockStyles::class, 'filter_render_block' ), 10 );
	}

	public function tear_down(): void {
		BlockStyles::hooks();

		$registry = WP_Block_Type_Registry::get_instance();

		// Put back exactly what was registered before, then let the registry add anything built.
		foreach ( $this->removed as $name => $type ) {
			if ( ! $registry->is_registered( $name ) ) {
				$registry->register( $type );
			}
		}
		Registry::register_all();

		parent::tear_down();
	}

	public function test_no_wee_block_is_registered(): void {
		foreach ( array_keys( WP_Block_Type_Registry::get_instance()->get_all_registered() ) as $name ) {
			$this->assertStringStartsNotWith( 'wee/', (string) $name );
		}
	}

	public function test_heading_text_stays_visible(): void {
		$html = do_blocks( '<!-- wp:wee/heading --><h2 class="wee-heading">Hello</h2><!-- /wp:wee/heading -->' );

		$this->assertStringContainsString( 'Hello', $html );
		$this->assertStringContainsString( '<h2 class="wee-heading">Hello</h2>', $html );
	}

	public function test_heading_with_attributes_stays_visible(): void {
		$html = do_blocks( '<!-- wp:wee/heading {"level":3,"weeStyle":{"desktop":{"color":"red"}}} --><h3 class="wee-heading">Hello</h3><!-- /wp:wee/heading -->' );

		$this->assertStringContainsString( 'Hello', $html );
	}

	public function test_text_stays_visible(): void {
		$html = do_blocks( '<!-- wp:wee/text --><p class="wee-text">Hello <strong>world</strong></p><!-- /wp:wee/text -->' );

		$this->assertStringContainsString( 'Hello', $html );
		$this->assertStringContainsString( '<strong>world</strong>', $html );
	}

	public function test_button_text_and_link_stay_visible(): void {
		$html = do_blocks( '<!-- wp:wee/button --><a class="wee-button" href="https://example.com/" target="_blank" rel="noopener noreferrer">Hello</a><!-- /wp:wee/button -->' );

		$this->assertStringContainsString( 'Hello', $html );
		$this->assertStringContainsString( 'href="https://example.com/"', $html );
	}

	public function test_nested_elements_stay_visible(): void {
		$content = '<!-- wp:wee/container --><div class="wee-container wee-container--boxed">'
			. '<!-- wp:wee/heading --><h2 class="wee-heading">Hello</h2><!-- /wp:wee/heading -->'
			. '<!-- wp:wee/text --><p class="wee-text">Body</p><!-- /wp:wee/text -->'
			. '</div><!-- /wp:wee/container -->';

		$html = do_blocks( $content );

		$this->assertStringContainsString( 'Hello', $html );
		$this->assertStringContainsString( 'Body', $html );
	}

	public function test_no_block_comment_leaks_into_the_page(): void {
		$html = do_blocks( '<!-- wp:wee/heading --><h2 class="wee-heading">Hello</h2><!-- /wp:wee/heading -->' );

		$this->assertStringNotContainsString( 'wp:wee', $html );
	}

	// test_media_elements_stay_clean
	public function test_spacer_renders_clean_html(): void {
		$html = do_blocks( '<!-- wp:wee/spacer {"weeStyle":{"desktop":{"minHeight":"80px"}}} --><div class="wee-spacer" aria-hidden="true"></div><!-- /wp:wee/spacer -->' );

		$this->assertStringContainsString( '<div class="wee-spacer" aria-hidden="true"></div>', $html );
		$this->assertStringNotContainsString( 'wp:', $html );
	}

	public function test_divider_renders_clean_html(): void {
		$html = do_blocks( '<!-- wp:wee/divider --><hr class="wee-divider"/><!-- /wp:wee/divider -->' );

		$this->assertStringContainsString( '<hr class="wee-divider"', $html );
		$this->assertStringNotContainsString( 'wp:', $html );
	}

	public function test_image_renders_clean_html(): void {
		$html = do_blocks( '<!-- wp:wee/image {"id":7} --><img class="wee-image" src="https://example.com/a.jpg" alt="A cat"/><!-- /wp:wee/image -->' );

		$this->assertStringContainsString( '<img class="wee-image" src="https://example.com/a.jpg" alt="A cat"/>', $html );
		$this->assertStringNotContainsString( 'wp:', $html );
	}

	public function test_icon_renders_clean_html(): void {
		$svg  = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';
		$html = do_blocks( '<!-- wp:wee/icon {"slug":"check"} --><span class="wee-icon">' . $svg . '</span><!-- /wp:wee/icon -->' );

		$this->assertStringContainsString( '<span class="wee-icon">' . $svg . '</span>', $html );
		$this->assertStringNotContainsString( 'wp:', $html );

		$empty = do_blocks( '<!-- wp:wee/icon --><span class="wee-icon"></span><!-- /wp:wee/icon -->' );

		$this->assertStringContainsString( '<span class="wee-icon"></span>', $empty );
		$this->assertStringNotContainsString( 'wp:', $empty );
	}
}
