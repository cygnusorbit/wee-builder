<?php
/**
 * Document: save/load round trip, post_content fallback, kses handling.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Model\Tree;

class DocumentTest extends WP_UnitTestCase {

	private static function basic(): array {
		return json_decode( (string) file_get_contents( __DIR__ . '/fixtures/documents/basic.json' ), true );
	}

	public function test_save_and_load_round_trip(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$post_id = self::factory()->post->create( array( 'post_type' => 'page' ) );

		$this->assertFalse( Document::is_enabled( $post_id ) );

		$saved = Document::save( $post_id, self::basic() );

		// Html::normalize_deep: kses output differs between WordPress versions (<br />, attribute order).
		$this->assertSame( \WeeBuilderTests\Html::normalize_deep( self::basic() ), \WeeBuilderTests\Html::normalize_deep( $saved ) );
		$this->assertSame( \WeeBuilderTests\Html::normalize_deep( self::basic() ), \WeeBuilderTests\Html::normalize_deep( Document::load( $post_id ) ) );
		$this->assertTrue( Document::is_enabled( $post_id ) );
		$this->assertSame( \WeeBuilderTests\Html::normalize_deep( self::basic() ), \WeeBuilderTests\Html::normalize_deep( json_decode( get_post_meta( $post_id, '_wee_data', true ), true ) ) );

		$content = get_post_field( 'post_content', $post_id );
		$this->assertStringStartsWith( '<!-- wee-builder -->', $content );
		$this->assertStringEndsWith( '<!-- /wee-builder -->', $content );
		$this->assertStringContainsString( 'Welcome to Wee-Builder', $content );
	}

	public function test_backslashes_and_quotes_survive(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$post_id = self::factory()->post->create();
		$text    = 'Say "hi" C:\\path\\n';

		Document::save(
			$post_id,
			array(
				'version' => 1,
				'root'    => array(
					array(
						'type'     => 'container',
						'children' => array( array( 'type' => 'heading', 'content' => array( 'text' => $text ) ) ),
					),
				),
			)
		);

		// The heading was put straight into the container, so it is wrapped in a column.
		$this->assertSame( $text, Document::load( $post_id )['root'][0]['children'][0]['children'][0]['content']['text'] );
	}

	public function test_kses_applies_for_users_without_unfiltered_html_and_is_restored(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$post_id = self::factory()->post->create( array( 'post_author' => get_current_user_id() ) );
		$before  = has_filter( 'content_save_pre', 'wp_filter_post_kses' );

		$result = Document::save( $post_id, self::basic() );

		$this->assertIsArray( $result );
		$this->assertSame( $before, has_filter( 'content_save_pre', 'wp_filter_post_kses' ) );
		$this->assertStringContainsString( 'Welcome to Wee-Builder', get_post_field( 'post_content', $post_id ) );
	}

	public function test_icon_svg_survives_kses_in_the_fallback_copy_without_unfiltered_html(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$this->assertFalse( current_user_can( 'unfiltered_html' ) );
		$post_id = self::factory()->post->create( array( 'post_author' => get_current_user_id() ) );
		$tree    = array(
			'root' => array(
				array(
					'type'     => 'container',
					'children' => array(
						array(
							'type'     => 'column',
							'children' => array(
								array( 'type' => 'icon', 'content' => array( 'slug' => 'star' ) ),
								array( 'type' => 'icon-box', 'content' => array( 'icon' => 'heart', 'title' => 'Box' ) ),
							),
						),
					),
				),
			),
		);

		$this->assertIsArray( Document::save( $post_id, $tree ) );
		$stored = get_post_field( 'post_content', $post_id, 'raw' );

		$this->assertMatchesRegularExpression( '/<svg [^>]*viewbox="0 0 24 24"/i', $stored );
		$this->assertMatchesRegularExpression( '/<svg [^>]*stroke-linecap="round"/i', $stored );
		$this->assertMatchesRegularExpression( '/<svg [^>]*aria-hidden="true"/i', $stored );
		$this->assertStringContainsString( '<path d="M12 2l3.09 6.26', $stored );
		$this->assertGreaterThanOrEqual( 2, substr_count( strtolower( $stored ), '<svg' ) );
		// Only for that update: the 'post' allow-list is back to normal.
		$this->assertArrayNotHasKey( 'path', wp_kses_allowed_html( 'post' ) );
		$this->assertFalse( has_filter( 'wp_kses_allowed_html', array( \WeeBuilder\Support\FallbackKses::class, 'allow' ) ) );
	}

	public function test_fallback_svg_allow_list_is_minimal_and_safe(): void {
		$svg = \WeeBuilder\Support\FallbackKses::svg();

		$this->assertSame( array( 'svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon' ), array_keys( $svg ) );
		foreach ( $svg as $attrs ) {
			foreach ( array( 'style', 'href', 'xlink:href', 'onload', 'onclick', 'src' ) as $bad ) {
				$this->assertArrayNotHasKey( $bad, $attrs );
			}
		}

		$allowed = \WeeBuilder\Support\FallbackKses::allow( wp_kses_allowed_html( 'post' ), 'post' );
		$dirty   = array(
			'<svg viewBox="0 0 24 24" onload="alert(1)"><script>alert(2)</script><use href="#x"/><path d="M1 1" style="x"/></svg>',
			// WordPress trunk drops more around foreignObject than 7.1; either way nothing unsafe stays.
			'<svg><foreignObject><b onclick="x">x</b></foreignObject><path d="M1 1"/></svg>',
		);
		foreach ( $dirty as $i => $html ) {
			$clean = strtolower( wp_kses( $html, $allowed ) );
			foreach ( array( 'onload', 'onclick', '<script', '<use', 'href', 'foreignobject', 'style=' ) as $bad ) {
				$this->assertStringNotContainsString( $bad, $clean, (string) $i );
			}
		}
		$this->assertStringContainsString( '<path d="M1 1"', wp_kses( $dirty[0], $allowed ) );
		$this->assertSame( array( 'b' => array() ), array_intersect_key( \WeeBuilder\Support\FallbackKses::allow( array( 'b' => array() ), 'data' ), array( 'b' => 1 ) ), 'other contexts untouched' );
		$this->assertArrayNotHasKey( 'svg', \WeeBuilder\Support\FallbackKses::allow( array( 'b' => array() ), 'data' ) );
	}

	public function test_missing_post_and_empty_meta(): void {
		$this->assertInstanceOf( WP_Error::class, Document::save( 999999, array() ) );
		$this->assertSame( Tree::empty(), Document::load( 999999 ) );
		$this->assertFalse( Document::is_enabled( 0 ) );
	}

	public function test_load_normalizes_tampered_meta(): void {
		$post_id = self::factory()->post->create();
		update_post_meta( $post_id, '_wee_data', wp_slash( '{"root":[{"type":"heading"},{"type":"container","content":{"tag":"<x>"}}]}' ) );

		$tree = Document::load( $post_id );

		$this->assertCount( 1, $tree['root'] );
		$this->assertSame( 'div', $tree['root'][0]['content']['tag'] );
	}
}
