<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Plugin;
use WeeBuilder\ThemeSupport;

class ThemeSupportTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		remove_theme_support( 'wee-builder' );
	}

	public function tear_down(): void {
		remove_theme_support( 'wee-builder' );
		parent::tear_down();
	}

	public function test_inactive_without_theme_support(): void {
		$this->assertFalse( ThemeSupport::is_active() );
		$this->assertSame( 'x', ThemeSupport::get( 'global_styles', 'x' ) );
	}

	public function test_reads_arguments_passed_by_theme(): void {
		add_theme_support( 'wee-builder', array( 'global_styles' => true ) );

		$this->assertTrue( ThemeSupport::is_active() );
		$this->assertTrue( ThemeSupport::get( 'global_styles' ) );
		$this->assertNull( ThemeSupport::get( 'unknown' ) );
	}

	public function test_support_without_arguments_returns_defaults(): void {
		add_theme_support( 'wee-builder' );

		$this->assertTrue( ThemeSupport::is_active() );
		$this->assertFalse( ThemeSupport::get( 'global_styles', false ) );
	}

	public function test_present_false_beats_default(): void {
		add_theme_support( 'wee-builder', array( 'templates' => false ) );

		$this->assertFalse( ThemeSupport::get( 'templates', true ) );
	}

	public function test_boot_without_theme_support_does_not_throw(): void {
		Plugin::boot();

		$this->assertFalse( ThemeSupport::is_active() );
	}
}
