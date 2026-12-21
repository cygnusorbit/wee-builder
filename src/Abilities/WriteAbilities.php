<?php
/**
 * Abilities (MCP phase 2): write abilities. Safe by design:
 *
 * - New pages are always created as drafts; nothing here publishes.
 * - Changing a live page needs `confirm_live: true`.
 * - Every save of an existing page keeps the previous tree once
 *   (restore-page undoes the last save).
 * - `dry_run: true` validates and returns the cleaned tree, stores nothing.
 * - Trees go through the same sanitizer as the editor (unknown element
 *   types and unsafe values are dropped); `warnings` says what changed.
 *
 * wee-builder/create-page, save-page, set-page-draft, restore-page,
 * save-template.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

use WeeBuilder\Document;
use WeeBuilder\Model\Tree;
use WeeBuilder\Support\EditAccess;
use WeeBuilder\Templates\Library;
use WeeBuilder\Templates\PostType;
use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class WriteAbilities {

	/**
	 * Post meta: the tree before the last AI save.
	 */
	public const META_PREV = '_wee_data_prev';

	/**
	 * Largest tree accepted, in bytes of JSON.
	 */
	public const MAX_BYTES = 2097152;

	/**
	 * Statuses that are visible to visitors.
	 */
	private const LIVE = array( 'publish', 'future', 'private' );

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
		$tree = array(
			'type'        => 'object',
			'description' => 'Document tree: { "root": [ node, ... ] }. A node is { "type", "content", "style", "advanced", "children" }; ids are optional. Use list-elements with `type` for valid types and content fields.',
			'properties'  => array( 'root' => array( 'type' => 'array', 'items' => array( 'type' => 'object' ) ) ),
			'required'    => array( 'root' ),
		);
		$dry  = array( 'type' => 'boolean', 'description' => 'Validate only: return the cleaned tree and warnings, store nothing.' );
		$live = array( 'type' => 'boolean', 'description' => 'Required to change a page that is live (published, scheduled or private).' );
		$id   = array( 'type' => 'integer', 'minimum' => 1 );
		$any  = array( 'type' => 'object', 'additionalProperties' => true );
		$perm = array( Registry::class, 'can_use' );
		$write = static fn( bool $destructive, bool $idempotent ): array => array(
			'annotations' => array(
				'readonly'    => false,
				'destructive' => $destructive,
				'idempotent'  => $idempotent,
			),
		);

		$defs['wee-builder/create-page']   = array(
			'label'               => __( 'Create a page (draft)', 'wee-builder' ),
			'description'         => __( 'Creates a new draft page or post built with Wee-Builder from a tree. It is never published by this ability; review it in the editor first.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'title'     => array( 'type' => 'string', 'minLength' => 1, 'maxLength' => 200 ),
					'tree'      => $tree,
					'post_type' => array( 'type' => 'string', 'enum' => array( 'page', 'post' ) ),
					'dry_run'   => $dry,
					'strict' => array( 'type' => 'boolean', 'description' => 'Refuse the save when anything in the tree could not be edited in the builder (see check-editability).' ),
				),
				'required'             => array( 'title', 'tree' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'create_page' ),
			'permission_callback' => $perm,
			'meta'                => $write( false, false ),
		);
		$defs['wee-builder/save-page']     = array(
			'label'               => __( 'Save a page tree', 'wee-builder' ),
			'description'         => __( 'Replaces the element tree of an existing page. The previous tree is kept once (see restore-page). A live page needs confirm_live. The page status is not changed.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'id'           => $id,
					'tree'         => $tree,
					'confirm_live' => $live,
					'dry_run'      => $dry,
					'strict' => array( 'type' => 'boolean', 'description' => 'Refuse the save when anything in the tree could not be edited in the builder (see check-editability).' ),
				),
				'required'             => array( 'id', 'tree' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'save_page' ),
			'permission_callback' => $perm,
			'meta'                => $write( true, true ),
		);
		$defs['wee-builder/set-page-draft'] = array(
			'label'               => __( 'Switch a page to draft', 'wee-builder' ),
			'description'         => __( 'Moves a page back to draft. A live page needs confirm_live. There is no publish ability: publishing is done by a person in the editor.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array( 'id' => $id, 'confirm_live' => $live ),
				'required'             => array( 'id' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'set_page_draft' ),
			'permission_callback' => $perm,
			'meta'                => $write( true, true ),
		);
		$defs['wee-builder/restore-page']  = array(
			'label'               => __( 'Restore the previous page tree', 'wee-builder' ),
			'description'         => __( 'Undoes the last save-page: puts back the tree kept before it. A live page needs confirm_live.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array( 'id' => $id, 'confirm_live' => $live ),
				'required'             => array( 'id' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'restore_page' ),
			'permission_callback' => $perm,
			'meta'                => $write( true, true ),
		);
		// wee-patch-434: delete-page / delete-template (move to the WordPress trash, never a permanent delete).
		$defs['wee-builder/delete-page'] = array(
			'label'               => __( 'Move a page to the trash', 'wee-builder' ),
			'description'         => __( 'Moves a page to the WordPress trash, where the site owner can restore it. Never deletes for good. A live page needs confirm_live.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array( 'id' => $id, 'confirm_live' => $live ),
				'required'             => array( 'id' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'delete_page' ),
			'permission_callback' => $perm,
			'meta'                => $write( true, true ),
		);
		$defs['wee-builder/delete-template'] = array(
			'label'               => __( 'Move a library template to the trash', 'wee-builder' ),
			'description'         => __( 'Moves a template from the Wee-Builder library to the WordPress trash, where the site owner can restore it. Never deletes for good.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array( 'id' => $id ),
				'required'             => array( 'id' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'delete_template' ),
			'permission_callback' => $perm,
			'meta'                => $write( true, true ),
		);
		$defs['wee-builder/save-template'] = array(
			'label'               => __( 'Save a template', 'wee-builder' ),
			'description'         => __( 'Saves a tree to the template library as a `section` (one container) or a whole `page`.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'title'   => array( 'type' => 'string', 'minLength' => 1, 'maxLength' => 100 ),
					'kind'    => array( 'type' => 'string', 'enum' => array( 'section', 'page' ) ),
					'tree'    => $tree,
					'dry_run' => $dry,
					'strict' => array( 'type' => 'boolean', 'description' => 'Refuse the save when anything in the tree could not be edited in the builder (see check-editability).' ),
				),
				'required'             => array( 'title', 'tree' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'save_template' ),
			'permission_callback' => $perm,
			'meta'                => $write( false, false ),
		);

		return $defs;
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function create_page( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$type  = isset( $input['post_type'] ) && 'post' === $input['post_type'] ? 'post' : 'page';
		$obj   = get_post_type_object( $type );

		if ( null === $obj || ! current_user_can( $obj->cap->create_posts ) ) {
			return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to create this content.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		$title = isset( $input['title'] ) && is_string( $input['title'] ) ? trim( sanitize_text_field( $input['title'] ) ) : '';
		if ( '' === $title ) {
			return new WP_Error( 'wee_builder_title', __( 'Give the page a title.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$checked = self::check_tree( $input['tree'] ?? null, 'p0', 'page', ! empty( $input['strict'] ) ); // wee-patch-441
		if ( $checked instanceof WP_Error ) {
			return $checked;
		}
		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true ) + $checked;
		}

		$id = wp_insert_post(
			array(
				'post_type'   => $type,
				'post_status' => 'draft',
				'post_title'  => wp_slash( $title ),
				'post_author' => get_current_user_id(),
			),
			true
		);
		if ( $id instanceof WP_Error ) {
			return $id;
		}

		$saved = Document::save( (int) $id, $input['tree'] );
		if ( $saved instanceof WP_Error ) {
			wp_delete_post( (int) $id, true );
			return $saved;
		}

		return self::page_result( (int) $id ) + array( 'warnings' => $checked['warnings'] );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function save_page( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$post  = self::editable_post( $input );
		if ( $post instanceof WP_Error ) {
			return $post;
		}
		$checked = self::check_tree( $input['tree'] ?? null, 'p' . $post->ID, 'page', ! empty( $input['strict'] ) ); // wee-patch-441
		if ( $checked instanceof WP_Error ) {
			return $checked;
		}
		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true, 'id' => $post->ID ) + $checked;
		}

		$live = self::live_guard( $post, $input );
		if ( $live instanceof WP_Error ) {
			return $live;
		}

		// Keep the tree as it is now, once, for restore-page.
		$raw = get_post_meta( $post->ID, Document::META_DATA, true );
		if ( is_string( $raw ) && '' !== $raw ) {
			update_post_meta( $post->ID, self::META_PREV, wp_slash( $raw ) );
		}

		$saved = Document::save( $post->ID, $input['tree'] );
		if ( $saved instanceof WP_Error ) {
			return $saved;
		}

		return self::page_result( $post->ID ) + array( 'warnings' => $checked['warnings'] );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function set_page_draft( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$post  = self::editable_post( $input );
		if ( $post instanceof WP_Error ) {
			return $post;
		}
		$live = self::live_guard( $post, $input );
		if ( $live instanceof WP_Error ) {
			return $live;
		}

		$result = wp_update_post( array( 'ID' => $post->ID, 'post_status' => 'draft' ), true );

		return $result instanceof WP_Error ? $result : self::page_result( $post->ID );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function restore_page( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$post  = self::editable_post( $input );
		if ( $post instanceof WP_Error ) {
			return $post;
		}
		$prev = get_post_meta( $post->ID, self::META_PREV, true );
		if ( ! is_string( $prev ) || '' === $prev ) {
			return new WP_Error( 'wee_builder_no_previous', __( 'There is no previous version to restore.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		$live = self::live_guard( $post, $input );
		if ( $live instanceof WP_Error ) {
			return $live;
		}

		$current = get_post_meta( $post->ID, Document::META_DATA, true );
		$saved   = Document::save( $post->ID, $prev );
		if ( $saved instanceof WP_Error ) {
			return $saved;
		}
		// Swap, so a second restore redoes it.
		update_post_meta( $post->ID, self::META_PREV, wp_slash( is_string( $current ) ? $current : '' ) );

		return self::page_result( $post->ID );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function save_template( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$kind  = isset( $input['kind'] ) && in_array( $input['kind'], PostType::KINDS, true ) ? (string) $input['kind'] : 'section';

		$checked = self::check_tree( $input['tree'] ?? null, 'tpl', $kind, ! empty( $input['strict'] ) ); // wee-patch-441
		if ( $checked instanceof WP_Error ) {
			return $checked;
		}
		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true ) + $checked;
		}

		$template = Library::create( $input['title'] ?? '', $kind, $input['tree'] );

		return $template instanceof WP_Error ? $template : array( 'template' => $template, 'warnings' => $checked['warnings'] );
	}

	/**
	 * Clean a tree without storing it.
	 *
	 * @param mixed  $tree Raw tree.
	 * @param string $seed Id seed.
	 * @param string $kind `page` or `section`.
	 * @return array{tree:array<string,mixed>,warnings:string[]}|WP_Error
	 */
	public static function check_tree( mixed $tree, string $seed, string $kind = 'page', bool $strict = false ): array|WP_Error {
		if ( ! is_array( $tree ) || ! isset( $tree['root'] ) || ! is_array( $tree['root'] ) ) {
			return new WP_Error( 'wee_builder_tree', __( 'The tree must be an object with a `root` list of nodes.', 'wee-builder' ), array( 'status' => 400 ) );
		}
		$json = wp_json_encode( $tree );
		if ( ! is_string( $json ) || strlen( $json ) > self::MAX_BYTES ) {
			return new WP_Error( 'wee_builder_tree_size', __( 'The tree is too large (2 MB limit).', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$clean    = ( new Tree() )->seed( $seed )->normalize( $tree );
		$after    = self::count( $clean['root'] );
		$warnings = array();

		if ( 0 === $after ) {
			return new WP_Error( 'wee_builder_tree_empty', __( 'The tree has no valid elements. Check the element types with list-elements.', 'wee-builder' ), array( 'status' => 400 ) );
		}
		$registry = \WeeBuilder\Elements\Registry::instance();
		foreach ( array_unique( self::types( $tree['root'] ) ) as $type ) {
			if ( ! $registry->has( $type ) ) {
				/* translators: %s: element type */
				$warnings[] = sprintf( __( 'Unknown element type "%s" was dropped.', 'wee-builder' ), $type );
			}
		}
		if ( 'section' === $kind && count( $clean['root'] ) > 1 ) {
			$warnings[] = __( 'A section keeps only its first container.', 'wee-builder' );
		}
		$warnings = array_merge( $warnings, self::dropped_settings( $tree['root'] ) ); // wee-patch-439.

		if ( $strict ) { // wee-patch-441: hard editability gate, nothing is saved when anything could not be edited.
			$report = \WeeBuilder\Model\Editability::check( $tree['root'] );
			if ( array() !== $report['problems'] ) {
				return new WP_Error(
					'wee_builder_not_editable',
					sprintf( 'Not saved: %d thing(s) could not be edited in the builder. Fix them or call without strict. See data.problems.', count( $report['problems'] ) ),
					array( 'status' => 422, 'problems' => array_slice( $report['problems'], 0, 50 ) )
				);
			}
		}

		return array( 'tree' => $clean, 'warnings' => $warnings );
	}

	/**
	 * Style properties and effect settings the sanitizer drops, as warnings. wee-patch-439.
	 *
	 * Every node is cleaned on its own with the same Sanitizer the tree uses, so raw and
	 * clean nodes never need matching. Empty and "off" values are not reported.
	 *
	 * @param array<mixed> $nodes Raw nodes.
	 * @return string[]
	 */
	private static function dropped_settings( array $nodes ): array {
		$registry = \WeeBuilder\Elements\Registry::instance();
		$san      = new \WeeBuilder\Model\Sanitizer();
		$known_fx = array();
		foreach ( \WeeBuilder\Model\NodeFeatures::sections() as $section ) {
			if ( is_array( $section ) && isset( $section['fields'] ) && is_array( $section['fields'] ) ) {
				foreach ( $section['fields'] as $key => $field ) {
					$known_fx[ (string) $key ] = is_array( $field ) ? $field : array();
				}
			}
		}

		$found = array();
		self::collect_dropped( $nodes, $registry, $san, $known_fx, $found, 0 );

		$out = array();
		foreach ( $found as $message => $count ) {
			if ( count( $out ) >= 20 ) {
				$out[] = 'More dropped settings were found and are not listed.';
				break;
			}
			$out[] = $count > 1 ? sprintf( '%s (on %d elements)', $message, $count ) : $message;
		}

		return $out;
	}

	/**
	 * @param array<mixed>                       $nodes    Raw nodes.
	 * @param \WeeBuilder\Elements\Registry      $registry Registry.
	 * @param \WeeBuilder\Model\Sanitizer        $san      Sanitizer.
	 * @param array<string,array<string,mixed>>  $known_fx Declared effect fields.
	 * @param array<string,int>                  $found    Message => count.
	 * @param int                                $depth    Depth guard.
	 */
	private static function collect_dropped( array $nodes, \WeeBuilder\Elements\Registry $registry, \WeeBuilder\Model\Sanitizer $san, array $known_fx, array &$found, int $depth ): void {
		if ( $depth > Tree::MAX_DEPTH + 2 ) {
			return;
		}
		foreach ( $nodes as $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}
			if ( isset( $node['type'] ) && is_string( $node['type'] ) && $registry->has( $node['type'] ) ) {
				self::node_dropped( $node, $san, $known_fx, $found );
			}
			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				self::collect_dropped( $node['children'], $registry, $san, $known_fx, $found, $depth + 1 );
			}
		}
	}

	/**
	 * @param array<string,mixed>               $node     Raw node.
	 * @param \WeeBuilder\Model\Sanitizer       $san      Sanitizer.
	 * @param array<string,array<string,mixed>> $known_fx Declared effect fields.
	 * @param array<string,int>                 $found    Message => count.
	 */
	public static function node_dropped( array $node, \WeeBuilder\Model\Sanitizer $san, array $known_fx, array &$found ): void {
		$add = static function ( string $message ) use ( &$found ): void {
			$found[ $message ] = ( $found[ $message ] ?? 0 ) + 1;
		};

		if ( isset( $node['style'] ) && is_array( $node['style'] ) ) {
			$clean   = $san->style( $node['style'] );
			$allowed = array_merge( \WeeBuilder\Model\Sanitizer::DEVICES, \WeeBuilder\Model\Sanitizer::STATES );
			foreach ( $node['style'] as $device => $props ) {
				if ( ! is_array( $props ) || array() === $props ) {
					continue;
				}
				if ( ! is_string( $device ) || ! in_array( $device, $allowed, true ) ) {
					$add( sprintf( 'Style group "%s" is not a device (desktop, tablet, mobile) or a state (hover, focus, active) and was dropped.', (string) $device ) );
					continue;
				}
				foreach ( $props as $prop => $value ) {
					if ( ! is_string( $prop ) || self::blank( $value ) ) {
						continue;
					}
					$kept = $clean[ $device ][ $prop ] ?? null;
					if ( is_array( $value ) ) {
						foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
							if ( isset( $value[ $side ] ) && ! self::blank( $value[ $side ] ) && ! isset( $kept[ $side ] ) ) {
								$add( sprintf( 'Style "%s.%s" (%s) was dropped: not a supported property, or the value is not allowed.', $prop, $side, $device ) );
							}
						}
					} elseif ( null === $kept ) {
						$add( sprintf( 'Style "%s" (%s) was dropped: not a supported property, or the value is not allowed.', $prop, $device ) );
					}
				}
			}
		}

		$advanced = isset( $node['advanced'] ) && is_array( $node['advanced'] ) ? $node['advanced'] : array();
		$fx       = isset( $advanced['fx'] ) && is_array( $advanced['fx'] ) ? $advanced['fx'] : array();
		if ( array() === $fx ) {
			return;
		}
		$clean_fx = \WeeBuilder\Model\NodeFeatures::sanitize( $fx, $san );
		foreach ( $fx as $key => $value ) {
			$key = (string) $key;
			if ( array_key_exists( $key, $clean_fx ) || self::blank( $value ) || false === $value || 0 === $value || '0' === $value || 'false' === $value ) {
				continue;
			}
			if ( ! isset( $known_fx[ $key ] ) ) {
				$add( sprintf( 'Effect "%s" is not a known effect and was dropped.', $key ) );
				continue;
			}
			$field = $known_fx[ $key ];
			$hint  = '';
			if ( 'number' === ( $field['type'] ?? '' ) ) {
				$hint = sprintf( ' (allowed: a number from %s to %s)', (string) ( $field['min'] ?? 10 ), (string) ( $field['max'] ?? 400 ) );
			} elseif ( 'select' === ( $field['type'] ?? '' ) && isset( $field['options'] ) && is_array( $field['options'] ) ) {
				$hint = ' (allowed: ' . implode( ', ', array_map( 'strval', array_values( $field['options'] ) ) ) . ')';
			}
			$add( sprintf( 'Effect "%s" has a value that is not allowed and was dropped%s.', $key, $hint ) );
		}
	}

	/**
	 * Null, an empty string, false or an empty list: nothing was asked for.
	 *
	 * @param mixed $value Raw value.
	 */
	private static function blank( mixed $value ): bool {
		return null === $value || '' === $value || false === $value || ( is_array( $value ) && array() === $value );
	}

	/**
	 * Element types used in a node list, recursively.
	 *
	 * @param array<mixed> $nodes Nodes.
	 * @return string[]
	 */
	private static function types( array $nodes ): array {
		$out = array();
		foreach ( $nodes as $node ) {
			if ( is_array( $node ) ) {
				if ( isset( $node['type'] ) && is_string( $node['type'] ) ) {
					$out[] = $node['type'];
				}
				if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
					$out = array_merge( $out, self::types( $node['children'] ) );
				}
			}
		}

		return $out;
	}

	/**
	 * Count nodes, recursively.
	 *
	 * @param array<mixed> $nodes Nodes.
	 */
	private static function count( array $nodes ): int {
		$n = 0;
		foreach ( $nodes as $node ) {
			if ( is_array( $node ) ) {
				$n += 1 + ( isset( $node['children'] ) && is_array( $node['children'] ) ? self::count( $node['children'] ) : 0 );
			}
		}

		return $n;
	}

	/**
	 * The post for an `id` input when this user may edit it.
	 *
	 * @param array<mixed> $input Input.
	 */
	private static function editable_post( array $input ): WP_Post|WP_Error {
		$id   = isset( $input['id'] ) ? (int) $input['id'] : 0;
		$post = $id > 0 ? get_post( $id ) : null;

		if ( ! $post instanceof WP_Post || ! EditAccess::supports( $post ) ) {
			return new WP_Error( 'wee_builder_not_found', __( 'Page not found, or it cannot be edited with Wee-Builder.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		if ( ! current_user_can( 'edit_post', $post->ID ) ) {
			return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to edit this page.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		return $post;
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function delete_page( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$post  = self::editable_post( $input );
		if ( $post instanceof WP_Error ) {
			return $post;
		}
		if ( ! current_user_can( 'delete_post', $post->ID ) ) {
			return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to delete this page.', 'wee-builder' ), array( 'status' => 403 ) );
		}
		if ( 'trash' === $post->post_status ) {
			return array( 'id' => $post->ID, 'status' => 'trash', 'trashed' => false );
		}
		$live = self::live_guard( $post, $input );
		if ( $live instanceof WP_Error ) {
			return $live;
		}
		if ( ! wp_trash_post( $post->ID ) ) {
			return new WP_Error( 'wee_builder_trash_failed', __( 'The page could not be moved to the trash.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		return array( 'id' => $post->ID, 'status' => 'trash', 'trashed' => true );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function delete_template( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$id    = isset( $input['id'] ) ? (int) $input['id'] : 0;
		$post  = $id > 0 ? get_post( $id ) : null;

		if ( ! $post instanceof WP_Post || PostType::NAME !== $post->post_type ) {
			return new WP_Error( 'wee_builder_not_found', __( 'Template not found.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		if ( ! current_user_can( 'delete_post', $post->ID ) ) {
			return new WP_Error( 'wee_builder_forbidden', __( 'You are not allowed to delete this template.', 'wee-builder' ), array( 'status' => 403 ) );
		}
		if ( 'trash' === $post->post_status ) {
			return array( 'id' => $post->ID, 'status' => 'trash', 'trashed' => false );
		}
		if ( ! wp_trash_post( $post->ID ) ) {
			return new WP_Error( 'wee_builder_trash_failed', __( 'The template could not be moved to the trash.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		return array( 'id' => $post->ID, 'status' => 'trash', 'trashed' => true );
	}

	/**
	 * A live page may only change with `confirm_live`.
	 *
	 * @param array<mixed> $input Input.
	 */
	private static function live_guard( WP_Post $post, array $input ): ?WP_Error {
		if ( in_array( $post->post_status, self::LIVE, true ) && empty( $input['confirm_live'] ) ) {
			return new WP_Error(
				'wee_builder_confirm_live',
				__( 'This page is live. Ask the site owner, then call again with confirm_live: true. Or work on a new draft page instead.', 'wee-builder' ),
				array( 'status' => 409 )
			);
		}

		return null;
	}

	/**
	 * @return array<string,mixed>
	 */
	private static function page_result( int $id ): array {
		$post = get_post( $id );

		return array(
			'id'       => $id,
			'status'   => $post instanceof WP_Post ? $post->post_status : '',
			'url'      => $post instanceof WP_Post ? ( 'publish' === $post->post_status ? (string) get_permalink( $post ) : (string) get_preview_post_link( $post ) ) : '',
			'edit_url' => admin_url( 'admin.php?page=wee-editor&post=' . $id ),
		);
	}
}
