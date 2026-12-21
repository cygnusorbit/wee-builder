<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\MediaAbilities;

final class AbilitiesMediaAbilitiesTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function test_creates_png_with_requested_size(): void {
		if ( ! function_exists( 'imagecreate' ) ) {
			$this->markTestSkipped( 'GD is not available.' );
		}
		$r = MediaAbilities::create_placeholder_image( array( 'width' => 120, 'height' => 80, 'color' => '#336699', 'label' => 'Hero' ) );
		$this->assertIsArray( $r );
		$info = getimagesize( get_attached_file( $r['id'] ) );
		$this->assertSame( 120, $info[0] );
		$this->assertSame( 80, $info[1] );
		$this->assertSame( 'image/png', $info['mime'] );
	}

	public function test_marks_attachment_as_placeholder(): void {
		if ( ! function_exists( 'imagecreate' ) ) {
			$this->markTestSkipped( 'GD is not available.' );
		}
		$r = MediaAbilities::create_placeholder_image( array( 'width' => 32, 'height' => 32 ) );
		$this->assertSame( '1', get_post_meta( $r['id'], MediaAbilities::META, true ) );
	}

	public function test_rejects_4001_px(): void {
		$r = MediaAbilities::create_placeholder_image( array( 'width' => 4001, 'height' => 100 ) );
		$this->assertWPError( $r );
		$this->assertSame( 'wee_builder_invalid_size', $r->get_error_code() );
	}

	public function test_rejects_bad_color(): void {
		$r = MediaAbilities::create_placeholder_image( array( 'width' => 100, 'height' => 100, 'color' => 'red' ) );
		$this->assertWPError( $r );
		$this->assertSame( 'wee_builder_invalid_color', $r->get_error_code() );
	}

	public function test_label_is_sanitized(): void {
		$this->assertSame( 'Hello', MediaAbilities::label( '<b>Hello</b> <script>alert(1)</script> ' . "\xF0\x9F\x98\x80" ) );
		$this->assertSame( 60, strlen( MediaAbilities::label( str_repeat( 'a', 200 ) ) ) );
	}

	public function test_subscriber_cannot_manage(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertFalse( MediaAbilities::can_manage() );
	}
}
