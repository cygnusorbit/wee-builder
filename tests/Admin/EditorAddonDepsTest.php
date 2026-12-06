<?php
/**
 * Add-ons can load a script before the editor.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorPage;

class EditorAddonDepsTest extends WP_UnitTestCase {

	public function tear_down(): void {
		remove_all_filters( 'wee_builder_editor_script_deps' );
		wp_deregister_script( 'wee-test-addon' );
		parent::tear_down();
	}

	private function deps( WP_Post $post ): array {
		$m = new ReflectionMethod( EditorPage::class, 'addon_deps' );
		$m->setAccessible( true );

		return $m->invoke( null, $post );
	}

	public function test_registered_handles_pass_and_forbidden_or_unknown_do_not(): void {
		wp_register_script( 'wee-test-addon', 'https://example.org/a.js', array(), '1', true );
		wp_register_script( 'wp-block-editor', 'https://example.org/b.js', array(), '1', true );

		add_filter(
			'wee_builder_editor_script_deps',
			static fn() => array( 'wee-test-addon', 'wp-block-editor', 'not-registered', 5 )
		);

		$post = get_post( self::factory()->post->create() );
		$this->assertSame( array( 'wee-test-addon' ), $this->deps( $post ) );
	}

	public function test_no_filter_means_no_deps(): void {
		$this->assertSame( array(), $this->deps( get_post( self::factory()->post->create() ) ) );
	}
}
