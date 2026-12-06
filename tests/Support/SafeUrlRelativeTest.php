<?php
/**
 * SafeUrl::esc() keeps bare relative links relative.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Support\SafeUrl;

class SafeUrlRelativeTest extends WP_UnitTestCase {

	public function test_bare_word_stays_relative(): void {
		$this->assertSame( 'contact', SafeUrl::esc( 'contact' ) );
		$this->assertSame( 'contact/team?x=1', SafeUrl::esc( 'contact/team?x=1' ) );
	}

	public function test_other_forms_are_unchanged(): void {
		$this->assertSame( '/contact', SafeUrl::esc( '/contact' ) );
		$this->assertSame( '#top', SafeUrl::esc( '#top' ) );
		$this->assertSame( '?a=1', SafeUrl::esc( '?a=1' ) );
		$this->assertSame( '../a', SafeUrl::esc( '../a' ) );
		$this->assertSame( './a', SafeUrl::esc( './a' ) );
		$this->assertSame( 'https://example.com/x', SafeUrl::esc( 'https://example.com/x' ) );
		$this->assertSame( 'mailto:a@b.co', SafeUrl::esc( 'mailto:a@b.co' ) );
		$this->assertSame( 'tel:+123', SafeUrl::esc( 'tel:+123' ) );
	}

	public function test_host_like_input_still_gets_a_scheme(): void {
		$this->assertSame( 'http://example.com/x', SafeUrl::esc( 'example.com/x' ) );
	}

	public function test_dangerous_values_stay_rejected(): void {
		$this->assertSame( '', SafeUrl::esc( 'javascript:alert(1)' ) );
		$this->assertSame( '', SafeUrl::esc( '' ) );
	}
}
