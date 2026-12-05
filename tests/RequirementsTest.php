<?php
/**
 * @package WeeBuilder
 */

use PHPUnit\Framework\TestCase;
use WeeBuilder\Requirements;

class RequirementsTest extends TestCase {

	public function test_old_php_yields_one_error(): void {
		$errors = Requirements::check( '8.0.30', '7.0' );
		$this->assertCount( 1, $errors );
		$this->assertStringContainsString( 'PHP 8.1', $errors[0] );
	}

	public function test_old_wordpress_yields_one_error(): void {
		$errors = Requirements::check( '8.3.0', '6.9' );
		$this->assertCount( 1, $errors );
		$this->assertStringContainsString( 'WordPress 7.0', $errors[0] );
	}

	public function test_supported_versions_yield_no_errors(): void {
		$this->assertSame( array(), Requirements::check( '8.3.0', '7.0' ) );
	}

	public function test_prerelease_wordpress_counts_as_release(): void {
		$this->assertSame( array(), Requirements::check( '8.3.0', '7.0-RC1' ) );
		$this->assertSame( array(), Requirements::check( '8.3.0', '7.1-beta2' ) );
		$this->assertSame( array(), Requirements::check( '8.3.0', '7.0-alpha-12345' ) );
	}

	public function test_both_old_yields_two_errors(): void {
		$this->assertCount( 2, Requirements::check( '8.0.30', '6.9' ) );
	}
}
