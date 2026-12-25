<?php
/**
 * Ability `wee-builder/convert-avada`: converts Avada (Fusion Builder) page content into a Wee-Builder tree.
 * Read-only: it returns the tree, the element counts and the list of things it could not carry over.
 * Save the result with create-page (draft) or save-page.
 *
 * wee-patch-1195.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Abilities;

use WeeBuilder\Legacy\AvadaConverter;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class ConvertAbilities {

	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	/**
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();
		$map  = array(
			'type'                 => 'object',
			'additionalProperties' => array( 'type' => 'string' ),
		);

		$defs['wee-builder/convert-avada'] = array(
			'label'               => __( 'Convert Avada content to a tree', 'wee-builder' ),
			'description'         => __( 'Stores nothing. Converts Avada (Fusion Builder) shortcode content, given as text or as the id of a page, into a Wee-Builder tree. Returns the tree, how many of each element were made, and every attribute or element that has no counterpart. Nothing is stored; use create-page or save-page with the tree.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'content' => array( 'type' => 'string', 'maxLength' => 2000000 ),
					'post_id' => array( 'type' => 'integer', 'minimum' => 1 ),
					'images'  => array( 'type' => 'object', 'description' => 'Attachment id => url, for images that are not on this site.', 'additionalProperties' => array( 'type' => 'string' ) ),
					'globals' => array( 'type' => 'object', 'description' => 'fusion_global id => shortcode content.', 'additionalProperties' => array( 'type' => 'string' ) ),
					'palette' => $map,
					'faqs'    => array( 'type' => 'array', 'description' => 'Questions for fusion_faq: {question, answer, category}.', 'items' => array( 'type' => 'object', 'additionalProperties' => array( 'type' => 'string' ) ) ), // wee-patch-1253
				),
				'additionalProperties' => false,
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'run' ),
			'permission_callback' => array( Registry::class, 'can_use' ),
			'meta'                => array(
				'annotations' => array(
					'readonly'    => false, // wee-patch-1196: POST, a page is too long for a url; it still stores nothing.
					'destructive' => false,
					'idempotent'  => true,
				),
			),
		);

		return $defs;
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function run( mixed $input = null ): array|WP_Error {
		$in      = is_array( $input ) ? $input : array();
		$content = isset( $in['content'] ) && is_string( $in['content'] ) ? $in['content'] : '';
		$post_id = isset( $in['post_id'] ) && is_numeric( $in['post_id'] ) ? (int) $in['post_id'] : 0;

		if ( '' === $content && $post_id > 0 ) {
			$post = get_post( $post_id );

			if ( ! $post ) {
				return new WP_Error( 'wee_builder_invalid_post', __( 'Invalid post ID.', 'wee-builder' ), array( 'status' => 404 ) );
			}

			$content = (string) $post->post_content;
			$title   = (string) $post->post_title; // wee-patch-1282.
		}

		if ( '' === trim( $content ) ) {
			return new WP_Error( 'wee_builder_no_content', __( 'Give content or the id of a page that has some.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$opts = isset( $title ) ? array( 'title' => $title ) : array();

		foreach ( array( 'images', 'globals', 'palette', 'faqs' ) as $key ) {
			if ( isset( $in[ $key ] ) && is_array( $in[ $key ] ) ) {
				$opts[ $key ] = $in[ $key ];
			}
		}

		if ( isset( $opts['images'] ) ) {
			$opts['images'] = array_combine( array_map( 'intval', array_keys( $opts['images'] ) ), array_values( $opts['images'] ) );
		}

		if ( isset( $opts['globals'] ) ) {
			$opts['globals'] = array_combine( array_map( 'intval', array_keys( $opts['globals'] ) ), array_values( $opts['globals'] ) );
		}

		return array( 'avada' => AvadaConverter::has_avada( $content ), 'source_length' => strlen( $content ) ) + AvadaConverter::convert( $content, $opts );
	}
}
