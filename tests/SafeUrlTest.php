<?php
/**
 * Support\SafeUrl must give the same answer as src/editor/support/safeHref.js
 * for every case in tests/fixtures/safe-url/cases.json.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Support\SafeUrl;

class SafeUrlTest extends WP_UnitTestCase {

	public function test_matches_the_shared_fixture(): void {
		$cases = json_decode( (string) file_get_contents( __DIR__ . '/fixtures/safe-url/cases.json' ), true );

		$this->assertGreaterThan( 100, count( $cases ) );

		$wrong = array();
		foreach ( $cases as $case ) {
			if ( SafeUrl::clean( $case[0] ) !== $case[1] ) {
				$wrong[] = $case;
			}
		}

		$this->assertSame( array(), $wrong );
	}

	/**
	 * Third value of a case = expected richtext_href() (missing = same as clean()).
	 */
	public function test_richtext_href_matches_the_shared_fixture(): void {
		$cases = json_decode( (string) file_get_contents( __DIR__ . '/fixtures/safe-url/cases.json' ), true );
		$wrong = array();

		foreach ( $cases as $case ) {
			$expected = $case[2] ?? $case[1];
			if ( SafeUrl::richtext_href( $case[0] ) !== $expected ) {
				$wrong[] = $case;
			}
		}

		$this->assertSame( array(), $wrong );
		$this->assertGreaterThan( 100, count( array_filter( $cases, static fn( $c ) => isset( $c[2] ) ) ) );
	}

	/**
	 * The PHP/JS port of wp_kses_bad_protocol() agrees with WordPress itself:
	 * a kept value is exactly what WordPress keeps; a rejected one is one
	 * WordPress would change (cut a scheme off).
	 */
	public function test_kses_port_agrees_with_wordpress(): void {
		$cases = json_decode( (string) file_get_contents( __DIR__ . '/fixtures/safe-url/cases.json' ), true );
		$wrong = array();

		foreach ( $cases as $case ) {
			$value = $case[0];
			$port  = SafeUrl::kses_protocol( $value );
			$real  = wp_kses_bad_protocol( $value, SafeUrl::SCHEMES );

			if ( ( null !== $port && $port !== $real ) || ( null === $port && $real === wp_kses_no_null( $value ) ) ) {
				$wrong[] = array( $value, $port, $real );
			}
		}

		$this->assertSame( array(), $wrong );
	}

	public function test_esc_leaves_the_attribute_out_instead_of_a_remainder(): void {
		$this->assertSame( '', SafeUrl::esc( 'javascript:alert(1)' ) );
		$this->assertSame( '', SafeUrl::esc( '#x:y' ) );
		$this->assertSame( '', SafeUrl::esc( '' ) );
		$this->assertSame( 'https://example.com/?a=1&#038;b=2', SafeUrl::esc( 'https://example.com/?a=1&b=2' ) );
		$this->assertSame( '/wiki/Category:Foo', SafeUrl::esc( '/wiki/Category:Foo' ) );
	}

	public function test_allowed_and_rejected(): void {
		$this->assertSame( 'https://example.com/a?b=1', SafeUrl::clean( ' https://example.com/a?b=1 ' ) );
		$this->assertSame( '/about', SafeUrl::clean( '/about' ) );
		$this->assertSame( 'contact', SafeUrl::clean( 'contact' ) );
		$this->assertSame( '', SafeUrl::clean( 'javascript:alert(1)' ) );
		$this->assertSame( '', SafeUrl::clean( '&#x6A;avascript:alert(1)' ) );
		$this->assertSame( '', SafeUrl::clean( 'data:text/html,x' ) );
		$this->assertSame( '', SafeUrl::clean( "\xff\xfe" ) );
		$this->assertSame( '', SafeUrl::clean( null ) );
	}
}
