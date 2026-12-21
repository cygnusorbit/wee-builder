<?php
/**
 * Abilities (MCP phase 3): render a page or an unsaved tree to HTML and CSS
 * so an AI can check what it built. Read-only; nothing is stored.
 *
 * wee-builder/render  { id } or { tree }  ->  { html, css, preview_url, truncated }
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

use WeeBuilder\Document;
use WeeBuilder\Render\Renderer;
use WeeBuilder\Style\GlobalStyles;
use WeeBuilder\Support\EditAccess;
use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class RenderAbilities {

	/**
	 * Default and largest output size, in characters, for html and css each.
	 */
	public const DEFAULT_CHARS = 60000;
	public const MAX_CHARS     = 400000;

	/**
	 * Add the definitions to the abilities filter.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	/**
	 * `wee_builder_abilities` callback.
	 *
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();

		$defs['wee-builder/render'] = array(
			'label'               => __( 'Render a page or tree', 'wee-builder' ),
			'description'         => __( 'Returns the front-end HTML and CSS of a saved page (`id`) or of a tree that is not saved yet (`tree`), plus the page preview URL. Use it to check a build before showing it to a person. Output is cut at max_chars (default 60000) per part and `truncated` says so.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'id'        => array( 'type' => 'integer', 'minimum' => 1 ),
					'tree'      => array( 'type' => 'object', 'properties' => array( 'root' => array( 'type' => 'array' ) ) ),
					'max_chars' => array( 'type' => 'integer', 'minimum' => 1000, 'maximum' => self::MAX_CHARS ),
				),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'render' ),
			'permission_callback' => array( Registry::class, 'can_use' ),
			'meta'                => array(
				'annotations' => array(
					'readonly'    => true,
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
	public static function render( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$max   = isset( $input['max_chars'] ) ? max( 1000, min( self::MAX_CHARS, (int) $input['max_chars'] ) ) : self::DEFAULT_CHARS;
		$url   = '';

		if ( isset( $input['id'] ) ) {
			$post = get_post( (int) $input['id'] );
			if ( ! $post instanceof WP_Post || ! EditAccess::supports( $post ) ) {
				return new WP_Error( 'wee_builder_not_found', __( 'Page not found, or it cannot be edited with Wee-Builder.', 'wee-builder' ), array( 'status' => 404 ) );
			}
			if ( ! current_user_can( 'edit_post', $post->ID ) ) {
				return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to edit this page.', 'wee-builder' ), array( 'status' => 403 ) );
			}
			$tree = Document::load( $post->ID );
			$url  = 'publish' === $post->post_status ? (string) get_permalink( $post ) : (string) get_preview_post_link( $post );
		} elseif ( isset( $input['tree'] ) && is_array( $input['tree'] ) ) {
			$json = wp_json_encode( $input['tree'] );
			if ( ! is_string( $json ) || strlen( $json ) > WriteAbilities::MAX_BYTES ) {
				return new WP_Error( 'wee_builder_tree_size', __( 'The tree is too large (2 MB limit).', 'wee-builder' ), array( 'status' => 413 ) );
			}
			$tree = $input['tree'];
		} else {
			return new WP_Error( 'wee_builder_render_input', __( 'Pass a page `id` or a `tree`.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$out  = ( new Renderer() )->render_with_css( $tree );
		$css  = GlobalStyles::css() . $out['css'];
		$html = (string) $out['html'];

		return array(
			'html'        => self::cut( $html, $max ),
			'css'         => self::cut( $css, $max ),
			'preview_url' => $url,
			'html_chars'  => strlen( $html ),
			'css_chars'   => strlen( $css ),
			'truncated'   => strlen( $html ) > $max || strlen( $css ) > $max,
		);
	}

	/**
	 * Cut a string to $max characters.
	 */
	private static function cut( string $text, int $max ): string {
		if ( strlen( $text ) <= $max ) {
			return $text;
		}

		return function_exists( 'mb_strcut' ) ? mb_strcut( $text, 0, $max ) : substr( $text, 0, $max );
	}
}
