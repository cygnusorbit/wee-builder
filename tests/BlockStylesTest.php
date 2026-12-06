<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Style\BlockStyles;
use WeeBuilder\Style\Compiler;

class BlockStylesTest extends WP_UnitTestCase {

	private const HANDLE = 'wee-builder-frontend';

	public function set_up(): void {
		parent::set_up();
		BlockStyles::reset();
		$this->drop_handle();
		BlockStyles::hooks();
	}

	public function tear_down(): void {
		BlockStyles::reset();
		$this->drop_handle();
		parent::tear_down();
	}

	private function drop_handle(): void {
		wp_dequeue_style( self::HANDLE );
		wp_deregister_style( self::HANDLE );
	}

	private function wee_block( string $name, array $attrs, string $html ): string {
		$json = array() === $attrs ? '' : ' ' . wp_json_encode( $attrs );
		return '<!-- wp:' . $name . $json . ' -->' . $html . '<!-- /wp:' . $name . ' -->';
	}

	private function inline_css(): string {
		$after = wp_styles()->get_data( self::HANDLE, 'after' );
		return is_array( $after ) ? implode( '', $after ) : '';
	}

	private function fire_wp_head(): void {
		ob_start();
		do_action( 'wp_head' );
		ob_end_clean();
	}

	public function test_class_for_is_stable_and_shaped(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );

		$this->assertSame( BlockStyles::class_for( 'wee/heading', $attrs ), BlockStyles::class_for( 'wee/heading', $attrs ) );
		$this->assertMatchesRegularExpression( '/^wee-[0-9a-f]{8}$/', BlockStyles::class_for( 'wee/heading', $attrs ) );
	}

	public function test_class_for_changes_with_style_hide_and_name(): void {
		$a = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$b = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'blue' ) ) );
		$c = $a + array( 'weeAdvanced' => array( 'hideOn' => array( 'mobile' ) ) );

		$this->assertNotSame( BlockStyles::class_for( 'wee/heading', $a ), BlockStyles::class_for( 'wee/heading', $b ) );
		$this->assertNotSame( BlockStyles::class_for( 'wee/heading', $a ), BlockStyles::class_for( 'wee/heading', $c ) );
		$this->assertNotSame( BlockStyles::class_for( 'wee/heading', $a ), BlockStyles::class_for( 'wee/text', $a ) );
	}

	public function test_class_for_ignores_other_advanced_keys(): void {
		$a = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$b = $a + array( 'weeAdvanced' => array( 'cssId' => 'x', 'cssClass' => 'y' ) );

		$this->assertSame( BlockStyles::class_for( 'wee/heading', $a ), BlockStyles::class_for( 'wee/heading', $b ) );
	}

	public function test_class_for_tolerates_odd_attributes(): void {
		$this->assertMatchesRegularExpression( '/^wee-[0-9a-f]{8}$/', BlockStyles::class_for( 'wee/x', array() ) );
		$this->assertMatchesRegularExpression( '/^wee-[0-9a-f]{8}$/', BlockStyles::class_for( 'wee/x', array( 'weeStyle' => 'nope', 'weeAdvanced' => 'nope' ) ) );
		$this->assertMatchesRegularExpression( '/^wee-[0-9a-f]{8}$/', BlockStyles::class_for( 'wee/x', array( 'weeStyle' => null, 'weeAdvanced' => array( 'hideOn' => null ) ) ) );
	}

	public function test_page_without_wee_blocks_loads_nothing(): void {
		do_blocks( '<!-- wp:paragraph --><p>Plain</p><!-- /wp:paragraph -->' );
		do_action( 'wp_enqueue_scripts' );

		$this->assertFalse( wp_style_is( self::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_style_is( self::HANDLE, 'done' ) );
	}

	public function test_wee_block_enqueues_style(): void {
		do_blocks( $this->wee_block( 'wee/heading', array(), '<h2 class="wee-heading">Hi</h2>' ) );

		$this->assertTrue( wp_style_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_style_is_registered_with_url_and_version(): void {
		BlockStyles::register_style();

		$style = wp_styles()->registered[ self::HANDLE ];

		$this->assertStringEndsWith( 'assets/frontend.css', $style->src );
		$this->assertSame( WEE_BUILDER_VERSION, $style->ver );
		$this->assertFileExists( WEE_BUILDER_PATH . 'assets/frontend.css' );
	}

	public function test_render_before_wp_enqueue_scripts_registers_lazily_then_enqueues(): void {
		$this->assertFalse( wp_style_is( self::HANDLE, 'registered' ) );

		do_blocks( $this->wee_block( 'wee/heading', array(), '<h2>Hi</h2>' ) );

		$this->assertTrue( wp_style_is( self::HANDLE, 'registered' ) );
		$this->assertTrue( wp_style_is( self::HANDLE, 'enqueued' ) );

		do_action( 'wp_enqueue_scripts' );

		$this->assertTrue( wp_style_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_wp_enqueue_scripts_registers_without_enqueueing(): void {
		do_action( 'wp_enqueue_scripts' );

		$this->assertTrue( wp_style_is( self::HANDLE, 'registered' ) );
		$this->assertFalse( wp_style_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_block_without_style_or_advanced_is_unchanged(): void {
		$html = '<h2 class="wee-heading">Hi</h2>';

		$this->assertSame( $html, BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading', 'attrs' => array() ) ) );
		$this->assertSame( $html, BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading' ) ) );
		$this->assertSame( $html, BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading', 'attrs' => 'bad' ) ) );
	}

	public function test_non_wee_block_is_untouched(): void {
		$html = '<p>Hi</p>';

		$this->assertSame(
			$html,
			BlockStyles::filter_render_block( $html, array( 'blockName' => 'core/paragraph', 'attrs' => array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) ) ) )
		);
		$this->assertSame( $html, BlockStyles::filter_render_block( $html, array( 'blockName' => null ) ) );
		$this->assertFalse( wp_style_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_empty_or_tagless_html_is_unchanged(): void {
		$block = array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) ) );

		$this->assertSame( '', BlockStyles::filter_render_block( '', $block ) );
		$this->assertSame( 'just text', BlockStyles::filter_render_block( 'just text', $block ) );
	}

	public function test_class_is_added_and_existing_class_kept(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class = BlockStyles::class_for( 'wee/heading', $attrs );
		$out   = BlockStyles::filter_render_block( '<h2 class="wee-heading">Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertStringContainsString( 'class="wee-heading ' . $class . '"', $out );
		$this->assertStringContainsString( '>Hi</h2>', $out );
	}

	public function test_class_added_only_to_first_tag(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class = BlockStyles::class_for( 'wee/container', $attrs );
		$out   = BlockStyles::filter_render_block( '<div><p>x</p></div>', array( 'blockName' => 'wee/container', 'attrs' => $attrs ) );

		$this->assertSame( 1, substr_count( $out, $class . '"' ) );
		$this->assertStringContainsString( '<p>x</p>', $out );
	}

	public function test_compiled_css_is_inline_before_wp_head(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class = BlockStyles::class_for( 'wee/heading', $attrs );
		$out   = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertSame( 0, did_action( 'wp_head' ) );
		$this->assertStringNotContainsString( '<style', $out );
		$this->assertSame( Compiler::compile( '.' . $class, $attrs['weeStyle'] ), $this->inline_css() );
	}

	public function test_css_is_prepended_as_style_tag_after_wp_head(): void {
		$this->fire_wp_head();

		$attrs = array( 'weeStyle' => array( 'tablet' => array( 'padding' => '4px' ) ) );
		$class = BlockStyles::class_for( 'wee/heading', $attrs );
		$css   = Compiler::compile( '.' . $class, $attrs['weeStyle'] );
		$out   = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertStringStartsWith( '<style>' . $css . '</style><h2 class="' . $class . '">', $out );
		$this->assertSame( '', $this->inline_css() );
		$this->assertTrue( wp_style_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_identical_blocks_emit_css_once_before_wp_head(): void {
		$attrs   = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class   = BlockStyles::class_for( 'wee/heading', $attrs );
		$css     = Compiler::compile( '.' . $class, $attrs['weeStyle'] );
		$content = $this->wee_block( 'wee/heading', $attrs, '<h2>One</h2>' ) . $this->wee_block( 'wee/heading', $attrs, '<h2>Two</h2>' );
		$out     = do_blocks( $content );

		$this->assertSame( 2, substr_count( $out, 'class="' . $class . '"' ) );
		$this->assertSame( 1, substr_count( $this->inline_css(), $css ) );
		$this->assertSame( $css, $this->inline_css() );
	}

	public function test_identical_blocks_emit_css_once_after_wp_head(): void {
		$this->fire_wp_head();

		$attrs   = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class   = BlockStyles::class_for( 'wee/heading', $attrs );
		$css     = Compiler::compile( '.' . $class, $attrs['weeStyle'] );
		$content = $this->wee_block( 'wee/heading', $attrs, '<h2>One</h2>' ) . $this->wee_block( 'wee/heading', $attrs, '<h2>Two</h2>' );
		$out     = do_blocks( $content );

		$this->assertSame( 1, substr_count( $out, $css ) );
		$this->assertSame( 2, substr_count( $out, 'class="' . $class . '"' ) );
	}

	public function test_reset_allows_css_to_be_emitted_again(): void {
		$this->fire_wp_head();

		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$block = array( 'blockName' => 'wee/heading', 'attrs' => $attrs );

		BlockStyles::filter_render_block( '<h2>A</h2>', $block );
		$this->assertStringNotContainsString( '<style>', BlockStyles::filter_render_block( '<h2>B</h2>', $block ) );

		BlockStyles::reset();
		$this->assertStringContainsString( '<style>', BlockStyles::filter_render_block( '<h2>C</h2>', $block ) );
	}

	public function test_css_id_is_sanitized(): void {
		$out = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'cssId' => 'a b<' ) ) ) );
		$this->assertStringContainsString( 'id="ab"', $out );

		$out = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'cssId' => 'my id!' ) ) ) );
		$this->assertStringContainsString( 'id="myid"', $out );
	}

	public function test_css_id_empty_after_sanitising_adds_no_id(): void {
		$html = '<h2>Hi</h2>';
		$out  = BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'cssId' => '!!<>' ) ) ) );

		$this->assertSame( $html, $out );
	}

	public function test_existing_id_is_never_replaced(): void {
		$out = BlockStyles::filter_render_block( '<h2 id="keep">Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'cssId' => 'new' ) ) ) );

		$this->assertStringContainsString( 'id="keep"', $out );
		$this->assertStringNotContainsString( 'id="new"', $out );
	}

	public function test_css_class_is_split_and_sanitized(): void {
		$out = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'cssClass' => '  my-class  b<ad  ok_1 ' ) ) ) );

		$this->assertStringContainsString( 'class="my-class bad ok_1"', $out );
	}

	public function test_odd_advanced_values_do_not_error(): void {
		$html = '<h2>Hi</h2>';

		foreach ( array( 'str', 5, null, array( 'cssId' => array( 'x' ), 'cssClass' => array( 'y' ), 'hideOn' => 'mobile' ) ) as $odd ) {
			$out = BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => $odd, 'weeStyle' => $odd ) ) );
			$this->assertSame( $html, $out );
		}
	}

	public function test_hide_on_mobile_css_is_emitted(): void {
		$attrs = array( 'weeAdvanced' => array( 'hideOn' => array( 'mobile' ) ) );
		$class = BlockStyles::class_for( 'wee/heading', $attrs );
		$out   = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertStringContainsString( 'class="' . $class . '"', $out );
		$this->assertSame( Compiler::hide( '.' . $class, array( 'mobile' ) ), $this->inline_css() );
		$this->assertSame( '@media (max-width:767px){.' . $class . '{display:none}}', $this->inline_css() );
	}

	public function test_style_and_hide_are_combined_in_order(): void {
		$attrs = array(
			'weeStyle'    => array( 'desktop' => array( 'color' => 'red' ) ),
			'weeAdvanced' => array( 'hideOn' => array( 'tablet', 'mobile' ) ),
		);
		$class = BlockStyles::class_for( 'wee/heading', $attrs );

		BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertSame(
			Compiler::compile( '.' . $class, $attrs['weeStyle'] ) . Compiler::hide( '.' . $class, array( 'tablet', 'mobile' ) ),
			$this->inline_css()
		);
	}

	public function test_unknown_hide_devices_produce_no_css(): void {
		$html = '<h2>Hi</h2>';
		$out  = BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'hideOn' => array( 'phone', 5, array( 'x' ), 'Mobile' ) ) ) ) );

		$this->assertSame( $html, $out );
		$this->assertSame( '', $this->inline_css() );
	}

	public function test_injection_value_never_reaches_output(): void {
		$this->fire_wp_head();

		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red;} body{display:none' ) ) );
		$html  = '<h2>Hi</h2>';
		$out   = BlockStyles::filter_render_block( $html, array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertSame( $html, $out );
		$this->assertStringNotContainsString( 'body{', $out );
	}

	public function test_output_style_element_never_contains_closing_style(): void {
		$this->fire_wp_head();

		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => '</style><script>alert(1)</script>' ) ) );
		$out   = BlockStyles::filter_render_block( '<h2>Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => $attrs ) );

		$this->assertSame( '<h2>Hi</h2>', $out );
	}

	public function test_discarded_render_does_not_suppress_css_in_the_real_render(): void {
		$this->fire_wp_head();

		$attrs   = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class   = BlockStyles::class_for( 'wee/heading', $attrs );
		$css     = Compiler::compile( '.' . $class, $attrs['weeStyle'] );
		$content = $this->wee_block( 'wee/heading', $attrs, '<h2>Hi</h2>' );

		// An earlier render whose output is thrown away (for example a plugin building a description inside wp_head).
		do_blocks( $content );

		$out = apply_filters( 'the_content', $content );

		$this->assertSame( 1, substr_count( $out, '<style>' . $css . '</style>' ) );
	}

	public function test_style_tag_is_emitted_once_within_one_content_pass(): void {
		$this->fire_wp_head();

		$attrs   = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$css     = Compiler::compile( '.' . BlockStyles::class_for( 'wee/heading', $attrs ), $attrs['weeStyle'] );
		$content = $this->wee_block( 'wee/heading', $attrs, '<h2>One</h2>' ) . $this->wee_block( 'wee/heading', $attrs, '<h2>Two</h2>' );

		$this->assertSame( 1, substr_count( apply_filters( 'the_content', $content ), $css ) );
	}

	public function test_class_inlined_before_wp_head_is_not_repeated_as_style_tag(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$block = array( 'blockName' => 'wee/heading', 'attrs' => $attrs );

		BlockStyles::filter_render_block( '<h2>A</h2>', $block );
		$this->fire_wp_head();

		$this->assertStringNotContainsString( '<style>', BlockStyles::filter_render_block( '<h2>B</h2>', $block ) );
	}

	public function test_html_led_by_comment_or_text_gets_class_on_first_tag(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) );
		$class = BlockStyles::class_for( 'wee/heading', $attrs );
		$block = array( 'blockName' => 'wee/heading', 'attrs' => $attrs );

		$this->assertStringContainsString( '<!-- c --><h2 class="' . $class . '">', BlockStyles::filter_render_block( '<!-- c --><h2>Hi</h2>', $block ) );
		$this->assertStringContainsString( 'lead <h2 class="' . $class . '">', BlockStyles::filter_render_block( 'lead <h2>Hi</h2>', $block ) );
	}

	public function test_leading_style_element_is_skipped(): void {
		$attrs = array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ), 'weeAdvanced' => array( 'cssId' => 'outer' ) );
		$class = BlockStyles::class_for( 'wee/container', $attrs );
		$out   = BlockStyles::filter_render_block( '<style>.a{color:blue}</style><div>x</div>', array( 'blockName' => 'wee/container', 'attrs' => $attrs ) );

		$this->assertStringStartsWith( '<style>.a{color:blue}</style><div ', $out );
		$this->assertSame( 1, preg_match( '/<div\b[^>]*\sclass="' . preg_quote( $class, '/' ) . '"[^>]*>x<\/div>/', $out ) );
		$this->assertSame( 1, preg_match( '/<div\b[^>]*\sid="outer"[^>]*>x<\/div>/', $out ) );
		$this->assertStringNotContainsString( '<style class=', $out );
		$this->assertStringNotContainsString( '<style id=', $out );
	}

	public function test_tagless_html_does_not_enqueue_the_handle(): void {
		$block = array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeStyle' => array( 'desktop' => array( 'color' => 'red' ) ) ) );

		BlockStyles::filter_render_block( 'just text', $block );
		BlockStyles::filter_render_block( '<!-- only a comment -->', $block );

		$this->assertFalse( wp_style_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_empty_id_attribute_counts_as_absent(): void {
		$out = BlockStyles::filter_render_block( '<h2 id="">Hi</h2>', array( 'blockName' => 'wee/heading', 'attrs' => array( 'weeAdvanced' => array( 'cssId' => 'new' ) ) ) );

		$this->assertStringContainsString( 'id="new"', $out );
	}

	public function test_hooks_are_registered_once(): void {
		BlockStyles::hooks();
		BlockStyles::hooks();

		$this->assertSame( 10, has_filter( 'render_block', array( BlockStyles::class, 'filter_render_block' ) ) );
		$this->assertSame( 1, has_filter( 'the_content', array( BlockStyles::class, 'reset_tag_registry' ) ) );
		$this->assertSame( 10, has_action( 'wp_enqueue_scripts', array( BlockStyles::class, 'register_style' ) ) );
	}
}
