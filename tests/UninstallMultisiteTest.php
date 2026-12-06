<?php
/**
 * Uninstall on a multisite network (P5): every site loses its global styles
 * options and saved templates; pages stay. Runs only in a multisite test
 * run: `WP_MULTISITE=1 vendor/bin/phpunit -c phpunit-multisite.xml.dist`
 * (the default configuration excludes the ms-required group).
 *
 * @group ms-required
 *
 * @package WeeBuilder
 */

use WeeBuilder\Style\GlobalStyles;
use WeeBuilder\Templates\Library;
use WeeBuilder\Uninstall;

class UninstallMultisiteTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();

		if ( ! is_multisite() ) {
			$this->markTestSkipped( 'Multisite only (WP_MULTISITE=1).' );
		}
	}

	public function test_run_cleans_every_site_of_the_network(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		grant_super_admin( get_current_user_id() );

		$sites = array( get_current_blog_id(), self::factory()->blog->create(), self::factory()->blog->create() );
		$data  = array();

		foreach ( $sites as $blog_id ) {
			switch_to_blog( $blog_id );
			GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'brand', 'value' => '#111111' ) ) ) );
			GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'brand', 'value' => '#222222' ) ) ) );
			$template = Library::create( 'Site ' . $blog_id, 'section', array( 'root' => array( array( 'type' => 'container' ) ) ) );
			$page     = self::factory()->post->create( array( 'post_type' => 'page', 'post_content' => 'Keep ' . $blog_id ) );

			$this->assertIsArray( $template );
			$this->assertNotFalse( get_option( GlobalStyles::OPTION_PREVIOUS ) );
			$data[ $blog_id ] = array( $template['id'], $page );
			restore_current_blog();
		}

		$this->assertCount( 3, array_unique( $sites ) );

		Uninstall::run();

		foreach ( $sites as $blog_id ) {
			switch_to_blog( $blog_id );
			$this->assertFalse( get_option( GlobalStyles::OPTION ), 'site ' . $blog_id );
			$this->assertFalse( get_option( GlobalStyles::OPTION_PREVIOUS ), 'site ' . $blog_id );
			$this->assertNull( get_post( $data[ $blog_id ][0] ), 'template on site ' . $blog_id );
			$this->assertSame( 'Keep ' . $blog_id, get_post_field( 'post_content', $data[ $blog_id ][1], 'raw' ), 'page on site ' . $blog_id );
			restore_current_blog();
		}

		$this->assertSame( $sites[0], get_current_blog_id(), 'back on the main site' );
		$this->assertFalse( ms_is_switched() );
	}
}
