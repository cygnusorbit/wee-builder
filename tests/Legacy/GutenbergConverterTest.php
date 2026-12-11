<?php
/**
 * Legacy\GutenbergConverter and its use by GET/POST /document/<id>.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Legacy\GutenbergConverter;
use WeeBuilder\Model\Tree;

class GutenbergConverterTest extends WP_UnitTestCase {

	private const OLD = <<<'HTML'
<!-- wp:wee/container {"tag":"section","contentWidth":"full","weeStyle":{"desktop":{"color":"#ff0000"}},"weeAdvanced":{"cssId":"hero","cssClass":"big","hideOn":["mobile"]}} -->
<section class="wp-block-wee-container wee-container wee-container--full"><!-- wp:wee/heading {"level":1} -->
<h1 class="wp-block-wee-heading wee-heading">Hello &amp; <em>welcome</em></h1>
<!-- /wp:wee/heading -->

<!-- wp:wee/text -->
<p class="wp-block-wee-text wee-text">Some <strong>bold</strong> text</p>
<!-- /wp:wee/text -->

<!-- wp:wee/button -->
<a class="wp-block-wee-button wee-button" href="https://example.com/a?x=1&amp;y=2" target="_blank" rel="noopener noreferrer nofollow">Go now</a>
<!-- /wp:wee/button -->

<!-- wp:wee/image {"id":7} -->
<img class="wp-block-wee-image wee-image" src="https://example.com/pic.jpg" alt="A pic"/>
<!-- /wp:wee/image -->

<!-- wp:wee/icon {"slug":"star"} -->
<span class="wp-block-wee-icon wee-icon"><svg></svg></span>
<!-- /wp:wee/icon -->

<!-- wp:wee/divider -->
<hr class="wp-block-wee-divider wee-divider"/>
<!-- /wp:wee/divider -->

<!-- wp:wee/spacer -->
<div class="wp-block-wee-spacer wee-spacer" aria-hidden="true"></div>
<!-- /wp:wee/spacer --></section>
<!-- /wp:wee/container -->
HTML;

	private static function find_all( array $tree, string $type ): array {
		$found = array();
		Tree::walk(
			$tree,
			static function ( array $node ) use ( $type, &$found ): void {
				if ( $type === $node['type'] ) {
					$found[] = $node;
				}
			}
		);

		return $found;
	}

	public function test_detects_old_blocks_only(): void {
		$this->assertTrue( GutenbergConverter::has_legacy( self::OLD ) );
		$this->assertFalse( GutenbergConverter::has_legacy( '<!-- wp:paragraph --><p>x</p><!-- /wp:paragraph -->' ) );
		$this->assertFalse( GutenbergConverter::has_legacy( '' ) );
	}

	public function test_converts_every_old_block(): void {
		$result = GutenbergConverter::convert( self::OLD );
		$tree   = $result['tree'];

		$this->assertSame( 8, $result['blocks'] );
		$this->assertSame( 0, $result['approximated'] );
		$this->assertCount( 1, $tree['root'] );

		$container = $tree['root'][0];
		$this->assertSame( 'container', $container['type'] );
		$this->assertSame( 'section', $container['content']['tag'] );
		$this->assertSame( 'full', $container['content']['contentWidth'] );
		$this->assertSame( '#ff0000', $container['style']['desktop']['color'] );
		$this->assertSame( 'hero', $container['advanced']['cssId'] );
		$this->assertSame( array( 'mobile' ), $container['advanced']['hideOn'] );
		$this->assertSame( 'column', $container['children'][0]['type'], 'elements sit in a column' );

		$heading = self::find_all( $tree, 'heading' )[0];
		$this->assertSame( 'Hello &amp; welcome', $heading['content']['text'], 'heading text is inline rich text, so a bare ampersand is stored encoded' );
		$this->assertSame( '1', $heading['content']['level'] );

		$text = self::find_all( $tree, 'text' )[0];
		$this->assertStringContainsString( '<strong>bold</strong>', $text['content']['html'] );

		$button = self::find_all( $tree, 'button' )[0];
		$this->assertSame( 'Go now', $button['content']['text'] );
		$this->assertSame( 'https://example.com/a?x=1&y=2', $button['content']['url'] );
		$this->assertTrue( $button['content']['target'] );
		$this->assertSame( 'nofollow', $button['content']['rel'] );

		$image = self::find_all( $tree, 'image' )[0];
		$this->assertSame( 7, $image['content']['image']['id'] );
		$this->assertSame( 'https://example.com/pic.jpg', $image['content']['image']['url'] );
		$this->assertSame( 'A pic', $image['content']['image']['alt'] );

		$this->assertSame( 'star', self::find_all( $tree, 'icon' )[0]['content']['slug'] );
		$this->assertCount( 1, self::find_all( $tree, 'divider' ) );
		$this->assertCount( 1, self::find_all( $tree, 'spacer' ) );
	}

	public function test_loose_elements_and_core_blocks_are_wrapped_and_counted(): void {
		$content = "<!-- wp:paragraph -->\n<p>Plain <b>one</b></p>\n<!-- /wp:paragraph -->\n\n"
			. "<!-- wp:wee/divider -->\n<hr class=\"wee-divider\"/>\n<!-- /wp:wee/divider -->\n\n"
			. "<!-- wp:list -->\n<ul><li>Item</li></ul>\n<!-- /wp:list -->\n\n"
			. "<!-- wp:group -->\n<div class=\"wp-block-group\"><!-- wp:heading {\"level\":3} -->\n<h3>Inside</h3>\n<!-- /wp:heading --></div>\n<!-- /wp:group -->";
		$result  = GutenbergConverter::convert( $content );

		$this->assertCount( 1, $result['tree']['root'], 'one container for the loose run' );
		$this->assertSame( 'container', $result['tree']['root'][0]['type'] );
		$this->assertSame( 2, $result['approximated'], 'the list and the group are simplified' );
		$this->assertCount( 1, self::find_all( $result['tree'], 'divider' ) );
		$this->assertSame( 'Inside', self::find_all( $result['tree'], 'heading' )[0]['content']['text'] );
		$this->assertStringContainsString( 'Item', self::find_all( $result['tree'], 'text' )[1]['content']['html'] );
	}

	public function test_hostile_old_content_is_cleaned_like_any_document(): void {
		$content = "<!-- wp:wee/button -->\n<a class=\"wee-button\" href=\"javascript:alert(1)\">Click</a>\n<!-- /wp:wee/button -->\n"
			. "<!-- wp:wee/text -->\n<p class=\"wee-text\">Hi<script>alert(2)</script><img src=x onerror=alert(3)></p>\n<!-- /wp:wee/text -->";
		$tree    = GutenbergConverter::convert( $content )['tree'];

		$this->assertSame( '', self::find_all( $tree, 'button' )[0]['content']['url'] );
		$html = self::find_all( $tree, 'text' )[0]['content']['html'];
		$this->assertStringNotContainsString( '<script', $html );
		$this->assertStringNotContainsString( 'onerror', $html );
	}

	public function test_get_document_returns_the_unsaved_conversion(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );

		$id       = self::factory()->post->create( array( 'post_type' => 'page', 'post_content' => self::OLD ) );
		$response = rest_get_server()->dispatch( new WP_REST_Request( 'GET', '/wee-builder/v1/document/' . $id ) );
		$data     = $response->get_data();

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array( 'blocks' => 8, 'approximated' => 0 ), $data['converted'] );
		$this->assertSame( 'container', $data['tree']['root'][0]['type'] );
		$this->assertSame( self::OLD, get_post_field( 'post_content', $id, 'raw' ), 'nothing is stored yet' );
		$this->assertSame( '', (string) get_post_meta( $id, Document::META_ENABLED, true ) );

		$plain = self::factory()->post->create( array( 'post_type' => 'page', 'post_content' => '<p>Just text</p>' ) );
		$data  = rest_get_server()->dispatch( new WP_REST_Request( 'GET', '/wee-builder/v1/document/' . $plain ) )->get_data();
		$this->assertArrayNotHasKey( 'converted', $data );
		$this->assertSame( array(), $data['tree']['root'] );

		$wp_rest_server = null;
	}

	public function test_first_save_keeps_the_old_content_once(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$id   = self::factory()->post->create( array( 'post_type' => 'page', 'post_content' => self::OLD ) );
		$tree = GutenbergConverter::convert( self::OLD )['tree'];

		$this->assertIsArray( Document::save( $id, $tree ) );
		$this->assertSame( self::OLD, get_post_meta( $id, Document::META_LEGACY, true ) );
		$this->assertStringContainsString( Document::OPEN, get_post_field( 'post_content', $id, 'raw' ) );

		Document::save( $id, Tree::empty() );
		$this->assertSame( self::OLD, get_post_meta( $id, Document::META_LEGACY, true ), 'the backup is never overwritten' );

		$this->assertNull( Document::legacy( $id ), 'a saved (enabled) page is not converted again' );
	}

	public function test_a_post_with_a_stored_tree_is_not_converted(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_content' => self::OLD ) );
		update_post_meta( $id, Document::META_DATA, wp_slash( (string) wp_json_encode( GutenbergConverter::convert( self::OLD )['tree'] ) ) );

		$this->assertNull( Document::legacy( $id ) );
	}
}
