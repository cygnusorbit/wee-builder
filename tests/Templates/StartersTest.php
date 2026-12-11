<?php
/**
 * Bundled starter sections (assets/starters/*.json): every node and every
 * content key survives Model\Tree / Model\Sanitizer unchanged.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Tree;
use WeeBuilder\Render\Renderer;
use WeeBuilder\Templates\Starters;

class StartersTest extends WP_UnitTestCase {

	/**
	 * @return array<string,array{0:string}>
	 */
	public function starter_provider(): array {
		$out = array();
		foreach ( array( 'hero', 'features', 'call-to-action', 'cards', 'footer', 'landing' ) as $slug ) {
			$out[ $slug ] = array( $slug );
		}
		return $out;
	}

	public function test_every_starter_file_is_listed(): void {
		$files = array_map( static fn( $f ) => basename( $f, '.json' ), glob( WEE_BUILDER_PATH . Starters::DIR . '*.json' ) );
		sort( $files );
		$slugs = array_keys( Starters::labels() );
		sort( $slugs );

		$this->assertSame( $slugs, $files );
		$this->assertSame( array( 'hero', 'features', 'call-to-action', 'cards', 'footer', 'landing' ), wp_list_pluck( Starters::all(), 'slug' ) );
		$this->assertSame( array_keys( Starters::labels() ), array_keys( Starters::categories() ) );
	}

	/**
	 * Compare a raw node with its normalized copy, recursively.
	 */
	private function same_node( array $raw, array $clean, string $path ): void {
		$this->assertSame( $raw['type'], $clean['type'], $path );

		$element = Registry::instance()->get( $raw['type'] );
		$this->assertNotNull( $element, $path );

		foreach ( $raw['content'] ?? array() as $key => $value ) {
			$this->assertArrayHasKey( $key, $clean['content'], $path . ': content key ' . $key . ' dropped' );
			$this->assertSame( $value, $clean['content'][ $key ], $path . ': content ' . $key . ' changed by the sanitizer' );
		}

		$this->assertSame( $raw['style'] ?? array(), $clean['style'], $path . ': style changed by the sanitizer' );

		$children = $raw['children'] ?? array();
		$this->assertCount( count( $children ), $clean['children'] ?? array(), $path . ': children dropped' );

		foreach ( $children as $i => $child ) {
			$this->same_node( $child, $clean['children'][ $i ], $path . '/' . $i );
		}
	}

	/**
	 * @dataProvider starter_provider
	 */
	public function test_starter_survives_the_sanitizer( string $slug ): void {
		$raw = Starters::raw( $slug );

		$this->assertIsArray( $raw, $slug . '.json is valid JSON' );
		$this->assertSame( 1, $raw['version'] );
		$this->assertSame( 'landing' === $slug ? 'page' : 'section', $raw['kind'] );
		if ( 'landing' === $slug ) {
			$this->assertGreaterThan( 1, count( $raw['root'] ), 'a page stacks several containers' );
		} else {
			$this->assertCount( 1, $raw['root'], 'a section is one container' );
		}

		$clean = ( new Tree() )->normalize( $raw );

		$this->assertCount( count( $raw['root'] ), $clean['root'] );
		foreach ( $raw['root'] as $i => $node ) {
			$this->same_node( $node, $clean['root'][ $i ], $slug . ':' . $i );
		}

		$html = ( new Renderer() )->render( $clean );
		$this->assertNotSame( '', $html );
		$this->assertStringNotContainsString( '{{assets}}', $html );
		$this->assertStringNotContainsString( 'wee-placeholder', $html );
	}

	public function test_assets_token_becomes_the_plugin_url(): void {
		$raw = Starters::raw( 'cards' );
		$url = $raw['root'][0]['children'][0]['children'][0]['content']['image']['url'];

		$this->assertSame( plugins_url( 'assets/starters/images/card-1.svg', WEE_BUILDER_FILE ), $url );
		$this->assertFileExists( WEE_BUILDER_PATH . 'assets/starters/images/card-1.svg' );
		$this->assertNull( Starters::raw( '../wee-builder' ) );
	}
}
