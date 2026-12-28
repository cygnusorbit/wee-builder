<?php
/**
 * Admin\EditorConfig: the window.weeEditorConfig contract with the JS editor.
 * tests/fixtures/editor/elements.json is shared with Jest
 * (src/editor/support/config.fixture.test.js).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorConfig;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\LayoutPresets;

class EditorConfigTest extends WP_UnitTestCase {

	public function tear_down(): void {
		remove_all_filters( 'wee_builder_tier' );
		parent::tear_down();
	}

	private static function json( mixed $value ): mixed {
		return json_decode( (string) wp_json_encode( $value ), true );
	}

	/**
	 * Select fields whose options come from the site (post types, taxonomies,
	 * menus): `type.key`. The fixture holds them as generated on a bare test
	 * site; another site (or a test suite that registers more types) has
	 * more, so they are compared as "every fixture option is still there,
	 * all well-formed" and left out of the exact comparison (P5).
	 */
	private const SITE_OPTIONS = array( 'search.postType', 'nav-menu.menu', 'posts-grid.postType', 'posts-grid.taxonomy' );

	/**
	 * Elements with the site-dependent option lists taken out:
	 * array{0: elements, 1: array<string, options>}.
	 */
	private static function split_site_options( array $elements ): array {
		$found = array();

		foreach ( $elements as $i => $element ) {
			foreach ( $element['schema'] ?? array() as $j => $field ) {
				$id = $element['type'] . '.' . ( $field['key'] ?? '' );

				if ( in_array( $id, self::SITE_OPTIONS, true ) ) {
					$found[ $id ] = $field['options'] ?? null;
					$elements[ $i ]['schema'][ $j ]['options'] = 'site-dependent';
				}
			}
		}

		return array( $elements, $found );
	}

	/**
	 * The countdown's default end date is "a week from now" (to the minute),
	 * so it is masked before elements are compared.
	 */
	private static function mask_dynamic( array $elements ): array {
		foreach ( $elements as $i => $element ) {
			if ( 'countdown' !== ( $element['type'] ?? '' ) ) {
				continue;
			}

			$elements[ $i ]['defaults']['target'] = 'dynamic';

			foreach ( $element['schema'] ?? array() as $j => $field ) {
				if ( 'target' === ( $field['key'] ?? '' ) ) {
					$elements[ $i ]['schema'][ $j ]['default'] = 'dynamic';
				}
			}
		}

		return $elements;
	}

	private function assert_matches_fixture(): void {
		$fixture = json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/editor/elements.json' ), true );

		list( $want, $want_options ) = self::split_site_options( self::mask_dynamic( $fixture ) );
		list( $have, $have_options ) = self::split_site_options( self::mask_dynamic( self::json( EditorConfig::elements( Registry::instance() ) ) ) );

		$this->assertSame( $want, $have );
		$ids = array_keys( $want_options );
		sort( $ids );
		$all = self::SITE_OPTIONS;
		sort( $all );
		$this->assertSame( $all, $ids, 'the fixture still has every site-dependent field' );
		$this->assertSame( array_keys( $want_options ), array_keys( $have_options ) );

		foreach ( $have_options as $id => $options ) {
			$this->assertIsArray( $options, $id );
			foreach ( $options as $option ) {
				$this->assertSame( array( 'value', 'label' ), array_keys( $option ), $id );
				$this->assertIsString( $option['value'], $id );
				$this->assertIsString( $option['label'], $id );
			}
			foreach ( $want_options[ $id ] as $option ) {
				$this->assertContains( $option, $options, $id . ': a core option of the bare site is missing' );
			}
		}
	}

	public function test_elements_match_the_shared_fixture(): void {
		$this->assert_matches_fixture();
	}

	public function test_fixture_comparison_survives_extra_post_types_taxonomies_and_menus(): void {
		register_post_type( 'wee_book', array( 'public' => true, 'label' => 'Books' ) );
		register_taxonomy( 'wee_genre', 'wee_book', array( 'public' => true, 'label' => 'Genres' ) );
		wp_create_nav_menu( 'Footer links' );

		$elements = array_column( self::json( EditorConfig::elements( Registry::instance() ) ), null, 'type' );
		$options  = static fn( string $type, string $key ): array => array_column( array_column( $elements[ $type ]['schema'], null, 'key' )[ $key ]['options'], 'label', 'value' );

		$this->assertArrayHasKey( 'wee_book', $options( 'search', 'postType' ), 'the extra type really shows up' );
		$this->assertArrayHasKey( 'wee_book', $options( 'posts-grid', 'postType' ) );
		$this->assertArrayHasKey( 'wee_genre', $options( 'posts-grid', 'taxonomy' ) );
		$this->assertContains( 'Footer links', $options( 'nav-menu', 'menu' ) );

		$this->assert_matches_fixture();

		unregister_taxonomy( 'wee_genre' );
		unregister_post_type( 'wee_book' );
	}

	public function test_element_entries(): void {
		$elements = array_column( self::json( EditorConfig::elements( Registry::instance() ) ), null, 'type' );

		$this->assertSame( array( 'column' ), $elements['container']['allowedChildren'] );
		$this->assertSame( 'column', $elements['container']['childWrapper'] );
		$this->assertSame( array( '*' ), $elements['column']['allowedChildren'] );
		$this->assertTrue( $elements['column']['explicitParentOnly'] );
		$this->assertNull( $elements['heading']['allowedChildren'] );
		$this->assertStringStartsWith( '{', (string) wp_json_encode( EditorConfig::element( Registry::instance()->get( 'divider' ) )['defaults'] ), 'defaults is an object' );

		$level = array_column( $elements['heading']['schema'], null, 'key' )['level'];
		$this->assertSame( array( '1', '2', '3', '4', '5', '6', 'span' ), array_column( $level['options'], 'value' ) );
		$this->assertSame( 'H1', $level['options'][0]['label'] );

		foreach ( $elements as $type => $element ) {
			foreach ( $element['schema'] as $field ) {
				$this->assertNotSame( 'checkbox', $field['type'], $type );
				$this->assertEmpty( array_diff( array_keys( $field ), array( 'key', 'label', 'type', 'default', 'options', 'min', 'max', 'step', 'unit', 'help', 'tab', 'item_schema', 'title_key', 'bulk_image', 'widget', 'group', 'cols', 'units', 'corners' ) ), $type );
			}
		}
	}

	public function test_options(): void {
		$this->assertSame(
			array(
				array( 'value' => '2', 'label' => 'B' ),
				array( 'value' => '10', 'label' => 'A' ),
				array( 'value' => '', 'label' => 'None' ),
			),
			EditorConfig::options( array( 2 => 'B', 10 => 'A', '' => 'None' ) )
		);
		$this->assertSame(
			array( array( 'value' => 'a', 'label' => 'A' ), array( 'value' => 'b', 'label' => 'b' ) ),
			EditorConfig::options( array( array( 'value' => 'a', 'label' => 'A' ), array( 'value' => 'b' ) ) )
		);
		$this->assertSame( array( array( 'value' => '0', 'label' => 'x' ) ), EditorConfig::options( array( 'x' ) ) );
		$this->assertSame( array(), EditorConfig::options( 'nope' ) );
	}

	public function test_build(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$page  = self::factory()->post->create_and_get( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'A <b>"page"</b>' ) );
		$built = self::json( EditorConfig::build( $page ) );

		$this->assertSame( $page->ID, $built['postId'] );
		$this->assertSame( 'A <b>"page"</b>', $built['title'] );
		$this->assertSame( 'draft', $built['status'] );
		$this->assertSame( rest_url(), $built['restRoot'] );
		$this->assertSame( 1, wp_verify_nonce( $built['nonce'], 'wp_rest' ) );
		$this->assertStringContainsString( 'wee-canvas=' . $page->ID, $built['canvasUrl'] );
		$this->assertStringContainsString( '_wpnonce=', $built['canvasUrl'] );
		$this->assertSame( admin_url( 'edit.php?post_type=page' ), $built['exitUrl'] );
		$this->assertStringContainsString( 'preview=true', $built['viewUrl'] );
		$this->assertSame( array( 'tablet' => 1024, 'mobile' => 767 ), $built['breakpoints'] );
		$this->assertSame( array( 'desktop', 'tablet', 'mobile' ), array_column( $built['devices'], 'key' ) );
		$this->assertSame( 1025, $built['devices'][0]['minWidth'], 'the desktop frame is never inside the tablet breakpoint' );
		$this->assertSame( self::json( LayoutPresets::all() ), $built['presets'] );
		$this->assertSame( 'free', $built['tier'] );
		$this->assertSame( '{}', wp_json_encode( EditorConfig::build( $page )['i18n'] ) );

		$post = self::factory()->post->create_and_get( array( 'post_status' => 'publish' ) );
		add_filter( 'wee_builder_tier', static fn() => 'pro' );
		$built = EditorConfig::build( $post );
		$this->assertSame( get_permalink( $post ), $built['viewUrl'] );
		$this->assertSame( admin_url( 'edit.php' ), $built['exitUrl'] );
		$this->assertSame( 'pro', $built['tier'] );
	}
}
