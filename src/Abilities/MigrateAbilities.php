<?php
/**
 * Convert Avada pages where they are, keeping the shortcodes for undo. wee-patch-1254.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

use WeeBuilder\Document;
use WeeBuilder\Legacy\AvadaConverter;
use WP_Error;

defined( 'ABSPATH' ) || exit;

/**
 * wee-builder/migrate-avada-page and wee-builder/undo-avada-page.
 */
class MigrateAbilities {

	/**
	 * Meta key of the untouched Avada content.
	 */
	public const META_SOURCE = '_wee_avada_content';

	public static function hooks(): void {
		add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
	}

	/**
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs   = is_array( $defs ) ? $defs : array();
		$shared = array(
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'permission_callback' => array( self::class, 'can' ),
			'meta'                => array(
				'annotations' => array( 'readonly' => false, 'destructive' => false, 'idempotent' => true ),
			),
		);
		$id     = array( 'post_id' => array( 'type' => 'integer', 'minimum' => 1 ) );

		$defs['wee-builder/migrate-avada-page'] = array(
			'label'            => __( 'Convert an Avada page in place', 'wee-builder' ),
			'description'      => __( 'Converts the Avada content of one page to Wee-Builder, keeping its ID and address. The shortcodes are kept for undo. Without confirm it only reports what would happen.', 'wee-builder' ),
			'input_schema'     => array(
				'type'                 => 'object',
				'properties'           => $id + array( 'confirm' => array( 'type' => 'boolean' ) ),
				'required'             => array( 'post_id' ),
				'additionalProperties' => false,
			),
			'execute_callback' => array( self::class, 'migrate' ),
		) + $shared;

		$defs['wee-builder/undo-avada-page'] = array(
			'label'            => __( 'Undo an Avada page conversion', 'wee-builder' ),
			'description'      => __( 'Puts the kept Avada shortcodes back and turns the builder off for the page.', 'wee-builder' ),
			'input_schema'     => array(
				'type'                 => 'object',
				'properties'           => $id,
				'required'             => array( 'post_id' ),
				'additionalProperties' => false,
			),
			'execute_callback' => array( self::class, 'undo' ),
		) + $shared;

		return $defs;
	}

	public static function can(): bool {
		return current_user_can( 'manage_options' ) && current_user_can( 'unfiltered_html' );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function migrate( mixed $input = null ): array|WP_Error {
		$in   = is_array( $input ) ? $input : array();
		$post = get_post( isset( $in['post_id'] ) ? (int) $in['post_id'] : 0 );

		if ( ! $post ) {
			return new WP_Error( 'wee_builder_invalid_post', __( 'Invalid post ID.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		if ( Document::is_enabled( $post->ID ) ) {
			return array( 'id' => $post->ID, 'skipped' => 'already built with Wee-Builder' );
		}

		$content = (string) $post->post_content;
		if ( ! AvadaConverter::has_avada( $content ) ) {
			return array( 'id' => $post->ID, 'skipped' => 'no Avada content' );
		}

		$fusion = get_option( 'fusion_options' );
		$colors = is_array( $fusion ) && isset( $fusion['color_palette'] ) ? (array) $fusion['color_palette'] : array();
		$pal    = array();
		foreach ( $colors as $slug => $row ) {
			if ( isset( $row['color'] ) ) {
				$pal[ (string) $slug ] = (string) $row['color'];
			}
		}

		$done   = AvadaConverter::convert( $content, array( 'palette' => $pal, 'faqs' => self::faqs( $post->ID ), 'title' => $post->post_title ) );
		$report = array(
			'id'      => $post->ID,
			'status'  => $post->post_status,
			'nodes'   => $done['nodes'],
			'dropped' => $done['dropped'],
			'gaps'    => $done['gaps'],
		);

		if ( empty( $done['tree']['root'] ) ) {
			return new WP_Error( 'wee_builder_empty', __( 'Nothing could be converted; the page was not changed.', 'wee-builder' ), array( 'status' => 422 ) );
		}
		if ( empty( $in['confirm'] ) ) {
			return $report + array( 'dry_run' => true );
		}

		// Kept once and never overwritten.
		if ( ! metadata_exists( 'post', $post->ID, self::META_SOURCE ) ) {
			add_post_meta( $post->ID, self::META_SOURCE, wp_slash( $content ), true );
		}

		$saved = Document::save( $post->ID, $done['tree'] );

		return $saved instanceof WP_Error ? $saved : $report + array( 'converted' => true );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function undo( mixed $input = null ): array|WP_Error {
		$in = is_array( $input ) ? $input : array();
		$id = isset( $in['post_id'] ) ? (int) $in['post_id'] : 0;

		if ( ! get_post( $id ) || ! metadata_exists( 'post', $id, self::META_SOURCE ) ) {
			return new WP_Error( 'wee_builder_no_previous', __( 'This page has no kept Avada content.', 'wee-builder' ), array( 'status' => 404 ) );
		}

		$source = (string) get_post_meta( $id, self::META_SOURCE, true );
		$kses   = false !== has_filter( 'content_save_pre', 'wp_filter_post_kses' );
		if ( $kses ) {
			kses_remove_filters();
		}
		$result = wp_update_post( array( 'ID' => $id, 'post_content' => wp_slash( $source ) ), true );
		if ( $kses ) {
			kses_init_filters();
		}
		if ( $result instanceof WP_Error ) {
			return $result;
		}

		delete_post_meta( $id, Document::META_ENABLED );
		delete_post_meta( $id, Document::META_DATA );

		return array( 'id' => $id, 'restored' => true, 'length' => strlen( $source ) );
	}

	/**
	 * Avada FAQ posts in the language of the page (WPML), all of them otherwise.
	 *
	 * @return array<int,array<string,string>>
	 */
	private static function faqs( int $page_id ): array {
		$lang = static function ( int $id, string $type ): string {
			$code = apply_filters( 'wpml_element_language_code', null, array( 'element_id' => $id, 'element_type' => $type ) );

			return is_string( $code ) ? $code : '';
		};
		$want = $lang( $page_id, 'post_page' );
		$out  = array();

		foreach ( get_posts( array( 'post_type' => 'avada_faq', 'post_status' => 'publish', 'numberposts' => 500, 'orderby' => 'menu_order date', 'order' => 'ASC' ) ) as $faq ) {
			if ( '' !== $want && $lang( $faq->ID, 'post_avada_faq' ) !== $want ) {
				continue;
			}
			$out[] = array( 'question' => (string) $faq->post_title, 'answer' => (string) $faq->post_content, 'category' => '' );
		}

		return $out;
	}
}
