<?php
/**
 * Abilities: generated placeholder images. wee-patch-427.
 *
 * - wee-builder/create-placeholder-image   flat-colour PNG (+ optional label) in the Media Library
 * - wee-builder/list-media                 images with placeholder flag and featured-image use (wee-patch-436)
 * - wee-builder/delete-placeholder-image   deletes only images this class made (wee-patch-436)
 *
 * Needs `upload_files`. No network: the picture is drawn with GD. 16 to 4000 px per side.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Abilities;

use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class MediaAbilities {

	public const MIN_SIDE  = 16;
	public const MAX_SIDE  = 4000;
	public const MAX_LABEL = 60;
	public const META      = '_wee_placeholder';

	/**
	 * Add the definitions to the abilities filter.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	public static function can_manage(): bool {
		return current_user_can( 'upload_files' );
	}

	/**
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();

		$defs['wee-builder/create-placeholder-image'] = array(
			'label'               => __( 'Create a placeholder image', 'wee-builder' ),
			'description'         => __( 'Draws a flat-colour PNG (16 to 4000 px per side, optional short label) and adds it to the Media Library. Returns the attachment id and url. Used for cloned templates so no third-party photos are copied.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'width'  => array( 'type' => 'integer', 'minimum' => self::MIN_SIDE, 'maximum' => self::MAX_SIDE ),
					'height' => array( 'type' => 'integer', 'minimum' => self::MIN_SIDE, 'maximum' => self::MAX_SIDE ),
					'color'  => array( 'type' => 'string', 'description' => 'Hex colour such as #cccccc (default).' ),
					'label'  => array( 'type' => 'string', 'maxLength' => self::MAX_LABEL ),
					'alt'    => array( 'type' => 'string', 'maxLength' => 200 ),
				),
				'required'             => array( 'width', 'height' ),
				'additionalProperties' => false,
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'create_placeholder_image' ),
			'permission_callback' => array( self::class, 'can_manage' ),
			'meta'                => array(
				'annotations' => array(
					'readonly'    => false,
					'destructive' => false,
					'idempotent'  => false,
				),
			),
		);

		$defs['wee-builder/list-media'] = array( // wee-patch-436
			'label'               => __( 'List media', 'wee-builder' ),
			'description'         => __( 'Lists images in the Media Library (newest first) with id, url, size, alt text, whether it is a generated placeholder, and how many posts use it as the featured image. Filter with placeholders_only or a search word.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'placeholders_only' => array( 'type' => 'boolean' ),
					'search'            => array( 'type' => 'string', 'maxLength' => 100 ),
					'limit'             => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => 100 ),
				),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'list_media' ),
			'permission_callback' => array( self::class, 'can_manage' ),
			'meta'                => array( 'annotations' => array( 'readonly' => true, 'destructive' => false, 'idempotent' => true ) ),
		);

		$defs['wee-builder/delete-placeholder-image'] = array(
			'label'               => __( 'Delete a placeholder image', 'wee-builder' ),
			'description'         => __( 'Permanently deletes an image made by create-placeholder-image (never any other image). If a post uses it as the featured image the call is refused unless force is true.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'id'    => array( 'type' => 'integer', 'minimum' => 1 ),
					'force' => array( 'type' => 'boolean', 'description' => 'Delete even if it is a featured image.' ),
				),
				'required'             => array( 'id' ),
				'additionalProperties' => false,
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'delete_placeholder_image' ),
			'permission_callback' => array( self::class, 'can_manage' ),
			'meta'                => array( 'annotations' => array( 'readonly' => false, 'destructive' => true, 'idempotent' => true ) ),
		);

		return $defs;
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function create_placeholder_image( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$w     = isset( $input['width'] ) && is_numeric( $input['width'] ) ? (int) $input['width'] : 0;
		$h     = isset( $input['height'] ) && is_numeric( $input['height'] ) ? (int) $input['height'] : 0;

		if ( $w < self::MIN_SIDE || $h < self::MIN_SIDE || $w > self::MAX_SIDE || $h > self::MAX_SIDE ) {
			return new WP_Error( 'wee_builder_invalid_size', sprintf( 'Width and height must be %d to %d pixels.', self::MIN_SIDE, self::MAX_SIDE ), array( 'status' => 400 ) );
		}

		$color = isset( $input['color'] ) && is_string( $input['color'] ) && '' !== trim( $input['color'] ) ? trim( $input['color'] ) : '#cccccc';
		$hex   = sanitize_hex_color( $color );
		if ( ! is_string( $hex ) || '' === $hex ) {
			return new WP_Error( 'wee_builder_invalid_color', __( 'The colour must be a hex value such as #cccccc.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		if ( ! function_exists( 'imagecreate' ) || ! function_exists( 'imagepng' ) ) {
			return new WP_Error( 'wee_builder_no_gd', __( 'The PHP GD extension is not available on this server.', 'wee-builder' ), array( 'status' => 501 ) );
		}

		$label = self::label( isset( $input['label'] ) && is_string( $input['label'] ) ? $input['label'] : '' );
		$alt   = isset( $input['alt'] ) && is_string( $input['alt'] ) ? sanitize_text_field( $input['alt'] ) : $label;
		$png   = self::draw( $w, $h, $hex, $label );
		if ( '' === $png ) {
			return new WP_Error( 'wee_builder_draw_failed', __( 'The image could not be drawn.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		$name   = sprintf( 'wee-placeholder-%dx%d-%s.png', $w, $h, strtolower( wp_generate_password( 6, false ) ) );
		$upload = wp_upload_bits( $name, null, $png );
		if ( ! empty( $upload['error'] ) ) {
			return new WP_Error( 'wee_builder_upload_failed', (string) $upload['error'], array( 'status' => 500 ) );
		}

		$id = wp_insert_attachment(
			array(
				'post_mime_type' => 'image/png',
				'post_title'     => '' !== $label ? $label : sprintf( 'Placeholder %dx%d', $w, $h ),
				'post_status'    => 'inherit',
			),
			(string) $upload['file']
		);
		if ( $id instanceof WP_Error || 0 === (int) $id ) {
			return new WP_Error( 'wee_builder_upload_failed', __( 'The image could not be added to the Media Library.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		require_once ABSPATH . 'wp-admin/includes/image.php';
		// A placeholder keeps the exact size asked for: no "-scaled" copy for pictures over 2560 px.
		add_filter( 'big_image_size_threshold', '__return_false', PHP_INT_MAX );
		wp_update_attachment_metadata( (int) $id, wp_generate_attachment_metadata( (int) $id, (string) $upload['file'] ) );
		remove_filter( 'big_image_size_threshold', '__return_false', PHP_INT_MAX );
		update_post_meta( (int) $id, self::META, 1 );
		update_post_meta( (int) $id, '_wp_attachment_image_alt', $alt );

		return array(
			'id'     => (int) $id,
			'url'    => (string) wp_get_attachment_url( (int) $id ),
			'width'  => $w,
			'height' => $h,
		);
	}

	/**
	 * Number of posts that use the attachment as their featured image. wee-patch-436.
	 */
	private static function used_by( int $id ): int {
		global $wpdb;

		return (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM {$wpdb->postmeta} WHERE meta_key = '_thumbnail_id' AND meta_value = %d", $id ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>
	 */
	public static function list_media( mixed $input = null ): array {
		$input = is_array( $input ) ? $input : array();
		$limit = isset( $input['limit'] ) ? max( 1, min( 100, (int) $input['limit'] ) ) : 50;
		$args  = array(
			'post_type'      => 'attachment',
			'post_status'    => 'inherit',
			'post_mime_type' => 'image',
			'posts_per_page' => $limit,
			'orderby'        => 'ID',
			'order'          => 'DESC',
			'no_found_rows'  => true,
		);
		if ( ! empty( $input['placeholders_only'] ) && 'false' !== $input['placeholders_only'] ) {
			$args['meta_key']   = self::META; // phpcs:ignore WordPress.DB.SlowDBQuery
			$args['meta_value'] = '1';        // phpcs:ignore WordPress.DB.SlowDBQuery
		}
		if ( isset( $input['search'] ) && is_string( $input['search'] ) && '' !== trim( $input['search'] ) ) {
			$args['s'] = sanitize_text_field( $input['search'] );
		}

		$out = array();
		foreach ( get_posts( $args ) as $post ) {
			if ( ! $post instanceof WP_Post || ! current_user_can( 'edit_post', $post->ID ) ) {
				continue;
			}
			$meta  = wp_get_attachment_metadata( $post->ID );
			$out[] = array(
				'id'          => $post->ID,
				'url'         => (string) wp_get_attachment_url( $post->ID ),
				'title'       => $post->post_title,
				'alt'         => (string) get_post_meta( $post->ID, '_wp_attachment_image_alt', true ),
				'width'       => is_array( $meta ) ? (int) ( $meta['width'] ?? 0 ) : 0,
				'height'      => is_array( $meta ) ? (int) ( $meta['height'] ?? 0 ) : 0,
				'placeholder' => '1' === (string) get_post_meta( $post->ID, self::META, true ),
				'used_by'     => self::used_by( $post->ID ),
			);
		}

		return array( 'media' => $out );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function delete_placeholder_image( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$id    = isset( $input['id'] ) ? (int) $input['id'] : 0;
		$post  = $id > 0 ? get_post( $id ) : null;
		if ( ! $post instanceof WP_Post || 'attachment' !== $post->post_type ) {
			return new WP_Error( 'wee_builder_media_not_found', __( 'Image not found.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		if ( '1' !== (string) get_post_meta( $id, self::META, true ) ) {
			return new WP_Error( 'wee_builder_not_placeholder', __( 'Only images made by create-placeholder-image can be deleted here.', 'wee-builder' ), array( 'status' => 409 ) );
		}
		if ( ! current_user_can( 'delete_post', $id ) ) {
			return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to delete this image.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		$used = self::used_by( $id );
		if ( $used > 0 && empty( $input['force'] ) ) {
			return new WP_Error( 'wee_builder_media_in_use', sprintf( 'This image is the featured image of %d post(s). Call again with force: true to delete it anyway.', $used ), array( 'status' => 409 ) );
		}
		if ( false === wp_delete_attachment( $id, true ) ) {
			return new WP_Error( 'wee_builder_delete_failed', __( 'The image could not be deleted.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		return array( 'id' => $id, 'deleted' => true, 'was_used_by' => $used );
	}

	/**
	 * ASCII-only, no tags, at most MAX_LABEL characters.
	 */
	public static function label( string $raw ): string {
		$text = sanitize_text_field( wp_strip_all_tags( $raw ) );
		$text = (string) preg_replace( '/[^\x20-\x7E]/', '', $text );

		return trim( substr( $text, 0, self::MAX_LABEL ) );
	}

	/**
	 * PNG bytes ('' on failure). A palette image keeps a 4000 x 4000 picture near 16 MB.
	 */
	private static function draw( int $w, int $h, string $hex, string $label ): string {
		$im = imagecreatetruecolor( $w, $h ); // wee-patch-466: true colour, so resized copies keep the colour
		if ( false === $im ) {
			return '';
		}

		$hex = ltrim( $hex, '#' );
		if ( 3 === strlen( $hex ) ) {
			$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
		}
		$r = (int) hexdec( substr( $hex, 0, 2 ) );
		$g = (int) hexdec( substr( $hex, 2, 2 ) );
		$b = (int) hexdec( substr( $hex, 4, 2 ) );

		imagefilledrectangle( $im, 0, 0, $w - 1, $h - 1, (int) imagecolorallocate( $im, $r, $g, $b ) );

		if ( '' !== $label ) {
			$font   = 5;
			$text_w = imagefontwidth( $font ) * strlen( $label );
			$text_h = imagefontheight( $font );
			if ( $text_w <= $w && $text_h <= $h ) {
				$dark = ( 0.299 * $r + 0.587 * $g + 0.114 * $b ) > 140;
				$ink  = $dark ? imagecolorallocate( $im, 40, 40, 40 ) : imagecolorallocate( $im, 255, 255, 255 );
				imagestring( $im, $font, (int) floor( ( $w - $text_w ) / 2 ), (int) floor( ( $h - $text_h ) / 2 ), $label, (int) $ink );
			}
		}

		ob_start();
		imagepng( $im, null, 9 );
		$bytes = (string) ob_get_clean();
		imagedestroy( $im );

		return $bytes;
	}
}
