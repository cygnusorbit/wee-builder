<?php
/**
 * Uninstall: removes the global styles option and the saved templates,
 * leaves builder pages intact; uninstall.php is guarded.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Style\GlobalStyles;
use WeeBuilder\Templates\Library;
use WeeBuilder\Uninstall;

class UninstallTest extends WP_UnitTestCase {

	public function test_run_removes_only_builder_data(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'brand', 'value' => '#ff0000' ) ) ) );
		GlobalStyles::save( array( 'colors' => array( array( 'slug' => 'brand', 'value' => '#00ff00' ) ) ) );
		$template = Library::create( 'Keep?', 'section', array( 'root' => array( array( 'type' => 'container' ) ) ) );
		$page     = self::factory()->post->create( array( 'post_type' => 'page' ) );
		Document::save( $page, array( 'root' => array( array( 'type' => 'container', 'children' => array( array( 'type' => 'heading', 'content' => array( 'text' => 'Stay' ) ) ) ) ) ) );
		$content = get_post_field( 'post_content', $page, 'raw' );

		$this->assertSame( Uninstall::OPTIONS, array( GlobalStyles::OPTION, GlobalStyles::OPTION_PREVIOUS, GlobalStyles::OPTION_NEXT, 'wee_builder_ai_key', 'wee_builder_ai_model' ) );
		$this->assertNotFalse( get_option( GlobalStyles::OPTION ) );
		$this->assertNotFalse( get_option( GlobalStyles::OPTION_PREVIOUS ) );

		Uninstall::run();

		$this->assertFalse( get_option( GlobalStyles::OPTION ) );
		$this->assertFalse( get_option( GlobalStyles::OPTION_PREVIOUS ) );
		$this->assertNull( get_post( $template['id'] ) );
		$this->assertSame( $content, get_post_field( 'post_content', $page, 'raw' ), 'page content untouched' );
		$this->assertStringContainsString( 'Stay', $content );
		$this->assertTrue( Document::is_enabled( $page ) );
		$this->assertNotSame( '', get_post_meta( $page, Document::META_DATA, true ) );
	}

	public function test_uninstall_file_is_guarded(): void {
		$source = (string) file_get_contents( WEE_BUILDER_PATH . 'uninstall.php' );

		$this->assertMatchesRegularExpression( "/if \\( ! defined\\( 'WP_UNINSTALL_PLUGIN' \\)[^\\n]*\\{\\s*exit;/", $source );
		$this->assertStringContainsString( '\\WeeBuilder\\Uninstall::run();', $source );

		// Loaded without the constant (a direct request), it stops before doing anything.
		$out = array();
		exec( escapeshellarg( PHP_BINARY ) . ' -r ' . escapeshellarg( 'define("ABSPATH", "/"); include ' . var_export( WEE_BUILDER_PATH . 'uninstall.php', true ) . '; echo "ran";' ), $out );
		$this->assertSame( array(), $out );
	}
}
