<?php
/**
 * Support\EditAccess: which posts the editor may open, and for whom.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Support\EditAccess;

class EditAccessTest extends WP_UnitTestCase {

	public function tear_down(): void {
		unregister_post_type( 'wee_secret' );
		unregister_post_type( 'wee_noeditor' );
		remove_all_filters( 'wee_builder_supports_post' );
		parent::tear_down();
	}

	private function as_role( string $role ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => $role ) ) );
	}

	public function test_pages_and_posts_for_editors(): void {
		$this->as_role( 'editor' );
		$page = self::factory()->post->create_and_get( array( 'post_type' => 'page' ) );
		$post = self::factory()->post->create_and_get();

		$this->assertTrue( EditAccess::check( $page ) );
		$this->assertTrue( EditAccess::check( $post->ID ) );
		$this->assertTrue( EditAccess::can_edit( $page ) );
	}

	public function test_status_codes(): void {
		$page = self::factory()->post->create( array( 'post_type' => 'page' ) );

		wp_set_current_user( 0 );
		$this->assertSame( 401, EditAccess::check( $page )->get_error_data()['status'] );

		$this->as_role( 'subscriber' );
		$this->assertSame( 403, EditAccess::check( $page )->get_error_data()['status'] );

		$this->as_role( 'administrator' );
		$this->assertSame( 404, EditAccess::check( 999999 )->get_error_data()['status'] );
		$this->assertSame( 404, EditAccess::check( 0 )->get_error_data()['status'] );
		$this->assertSame( 404, EditAccess::check( 'nope' )->get_error_data()['status'] );
	}

	public function test_unsupported_content(): void {
		$this->as_role( 'administrator' );

		register_post_type( 'wee_secret', array( 'public' => false, 'show_ui' => true ) );
		register_post_type( 'wee_noeditor', array( 'public' => true, 'show_ui' => true, 'supports' => array( 'title' ) ) );

		$attachment = self::factory()->attachment->create_object(
			array(
				'file'           => 'image.jpg',
				'post_parent'    => 0,
				'post_mime_type' => 'image/jpeg',
			)
		);
		$trashed  = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'trash' ) );
		$secret   = self::factory()->post->create( array( 'post_type' => 'wee_secret' ) );
		$noeditor = self::factory()->post->create( array( 'post_type' => 'wee_noeditor' ) );

		foreach ( array( $attachment, $trashed, $secret, $noeditor ) as $id ) {
			$this->assertFalse( EditAccess::supports( $id ), "post $id" );
			$this->assertSame( 403, EditAccess::check( $id )->get_error_data()['status'], "post $id" );
		}
	}

	public function test_filter_can_narrow(): void {
		$this->as_role( 'administrator' );
		$post = self::factory()->post->create();
		add_filter(
			'wee_builder_supports_post',
			static fn( $supports, $p ) => $supports && 'post' !== $p->post_type,
			10,
			2
		);

		$this->assertFalse( EditAccess::can_edit( $post ) );
		$this->assertTrue( EditAccess::can_edit( self::factory()->post->create( array( 'post_type' => 'page' ) ) ) );
	}
}
