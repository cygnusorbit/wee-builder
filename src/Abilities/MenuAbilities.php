<?php
/**
 * Abilities (MCP phase 6b): navigation menus (used by the Nav Menu element
 * and the header).
 *
 * - wee-builder/list-menus
 * - wee-builder/get-menu            nested items
 * - wee-builder/save-menu           create a menu, or replace the items of one
 * - wee-builder/restore-menu        undo the last save-menu of a menu
 * - wee-builder/assign-menu-location  put a menu in a theme location (live)
 *
 * Needs `edit_theme_options`. A menu that is in a theme location is live, so
 * replacing its items or assigning a location needs `confirm_live: true`.
 * Links are custom links (http, https, mailto, tel, relative, #anchor) or a
 * page/post by id; other schemes are dropped. At most 200 items, 4 levels.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class MenuAbilities {

	public const MAX_ITEMS = 200;
	public const MAX_DEPTH = 4;

	/**
	 * Option prefix: the items of a menu before its last save (one level).
	 */
	public const PREV = 'wee_builder_menu_prev_';

	/**
	 * Add the definitions to the abilities filter.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	public static function can_manage(): bool {
		return current_user_can( 'edit_theme_options' );
	}

	/**
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();
		$any  = array( 'type' => 'object', 'additionalProperties' => true );
		$id   = array( 'type' => 'integer', 'minimum' => 1 );
		$live = array( 'type' => 'boolean', 'description' => 'Required to change a menu that is in a theme location (live on the site).' );
		$meta = static fn( bool $readonly, bool $destructive, bool $idempotent ): array => array(
			'annotations' => array(
				'readonly'    => $readonly,
				'destructive' => $destructive,
				'idempotent'  => $idempotent,
			),
		);
		$perm = array( self::class, 'can_manage' );
		$item = array(
			'type'        => 'object',
			'description' => '{ "title": "About", "url": "/about" } or { "title": "About", "page_id": 12 }; optional "target": "_blank" and "children": [ items ].',
			'properties'  => array(
				'title'    => array( 'type' => 'string' ),
				'url'      => array( 'type' => 'string' ),
				'page_id'  => array( 'type' => 'integer' ),
				'target'   => array( 'type' => 'string', 'enum' => array( '', '_blank' ) ),
				'children' => array( 'type' => 'array', 'items' => array( 'type' => 'object' ) ),
			),
			'required'    => array( 'title' ),
		);

		$defs['wee-builder/list-menus']  = array(
			'label'               => __( 'List menus', 'wee-builder' ),
			'description'         => __( 'Lists navigation menus (id, name, item count, theme locations) and the theme\'s menu locations.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'additionalProperties' => false, 'default' => array() ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'list_menus' ),
			'permission_callback' => $perm,
			'meta'                => $meta( true, false, true ),
		);
		$defs['wee-builder/get-menu']    = array(
			'label'               => __( 'Get a menu', 'wee-builder' ),
			'description'         => __( 'Returns a menu with its nested items (id, title, url, target, children).', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'properties' => array( 'id' => $id ), 'required' => array( 'id' ), 'additionalProperties' => false ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'get_menu' ),
			'permission_callback' => $perm,
			'meta'                => $meta( true, false, true ),
		);
		$defs['wee-builder/save-menu']   = array(
			'label'               => __( 'Save a menu', 'wee-builder' ),
			'description'         => __( 'Creates a menu (pass `name`) or replaces all items of a menu (pass `id`). The previous items are kept once (restore-menu). A menu in a theme location needs confirm_live. A new menu is not placed in a location.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'id'           => $id,
					'name'         => array( 'type' => 'string', 'maxLength' => 100 ),
					'items'        => array( 'type' => 'array', 'items' => $item ),
					'confirm_live' => $live,
					'dry_run'      => array( 'type' => 'boolean' ),
				),
				'required'             => array( 'items' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'save_menu' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, true ),
		);
		$defs['wee-builder/restore-menu'] = array(
			'label'               => __( 'Restore the previous menu items', 'wee-builder' ),
			'description'         => __( 'Undoes the last save-menu of a menu. A menu in a theme location needs confirm_live.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'properties' => array( 'id' => $id, 'confirm_live' => $live ), 'required' => array( 'id' ), 'additionalProperties' => false ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'restore_menu' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, false ),
		);
		$defs['wee-builder/assign-menu-location'] = array(
			'label'               => __( 'Put a menu in a theme location', 'wee-builder' ),
			'description'         => __( 'Assigns a menu to a registered theme location (or removes it with menu id 0). This changes the live site: it always needs confirm_live: true.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array( 'location' => array( 'type' => 'string' ), 'id' => array( 'type' => 'integer', 'minimum' => 0 ), 'confirm_live' => $live ),
				'required'             => array( 'location', 'id', 'confirm_live' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'assign_location' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, true ),
		);

		return $defs;
	}

	/**
	 * @return array<string,mixed>
	 */
	public static function list_menus(): array {
		$locations = get_nav_menu_locations();
		$out       = array();

		foreach ( wp_get_nav_menus() as $menu ) {
			$items = wp_get_nav_menu_items( $menu->term_id );
			$out[] = array(
				'id'        => (int) $menu->term_id,
				'name'      => $menu->name,
				'items'     => is_array( $items ) ? count( $items ) : 0,
				'locations' => array_keys( array_filter( $locations, static fn( $m ) => (int) $m === (int) $menu->term_id ) ),
			);
		}

		return array( 'menus' => $out, 'locations' => get_registered_nav_menus() );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function get_menu( mixed $input = null ): array|WP_Error {
		$menu = self::menu( $input );

		return $menu instanceof WP_Error ? $menu : array(
			'id'    => (int) $menu->term_id,
			'name'  => $menu->name,
			'items' => self::export( (int) $menu->term_id ),
		);
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function save_menu( mixed $input = null ): array|WP_Error {
		$input    = is_array( $input ) ? $input : array();
		$warnings = array();
		$count    = 0;
		$items    = self::clean( isset( $input['items'] ) && is_array( $input['items'] ) ? $input['items'] : array(), 1, $count, $warnings );

		if ( array() === $items ) {
			return new WP_Error( 'wee_builder_menu_empty', __( 'The menu has no valid items.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$menu = null;
		if ( isset( $input['id'] ) ) {
			$menu = self::menu( $input );
			if ( $menu instanceof WP_Error ) {
				return $menu;
			}
			if ( self::in_location( (int) $menu->term_id ) && empty( $input['confirm_live'] ) ) {
				return self::live_error();
			}
		} elseif ( ! isset( $input['name'] ) || ! is_string( $input['name'] ) || '' === trim( $input['name'] ) ) {
			return new WP_Error( 'wee_builder_menu_name', __( 'Pass a menu `id` to replace, or a `name` to create one.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true, 'items' => $items, 'count' => $count, 'warnings' => $warnings );
		}

		if ( null === $menu ) {
			$menu_id = wp_update_nav_menu_object( 0, array( 'menu-name' => sanitize_text_field( $input['name'] ) ) );
			if ( $menu_id instanceof WP_Error ) {
				return $menu_id;
			}
		} else {
			$menu_id = (int) $menu->term_id;
			update_option( self::PREV . $menu_id, self::export( $menu_id ), false );
			self::clear( $menu_id );
		}

		$made = self::build( (int) $menu_id, $items );
		if ( $made instanceof WP_Error ) {
			return $made;
		}

		return array( 'id' => (int) $menu_id, 'count' => $count, 'warnings' => $warnings, 'items' => self::export( (int) $menu_id ) );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function restore_menu( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$menu  = self::menu( $input );
		if ( $menu instanceof WP_Error ) {
			return $menu;
		}
		$id   = (int) $menu->term_id;
		$prev = get_option( self::PREV . $id, null );
		if ( ! is_array( $prev ) || array() === $prev ) {
			return new WP_Error( 'wee_builder_no_previous', __( 'There is no earlier version of this menu to restore.', 'wee-builder' ), array( 'status' => 409 ) );
		}
		if ( self::in_location( $id ) && empty( $input['confirm_live'] ) ) {
			return self::live_error();
		}

		$current = self::export( $id );
		self::clear( $id );
		$made = self::build( $id, $prev );
		if ( $made instanceof WP_Error ) {
			return $made;
		}
		update_option( self::PREV . $id, $current, false );

		return array( 'id' => $id, 'items' => self::export( $id ) );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function assign_location( mixed $input = null ): array|WP_Error {
		$input    = is_array( $input ) ? $input : array();
		$location = isset( $input['location'] ) && is_string( $input['location'] ) ? $input['location'] : '';
		$id       = isset( $input['id'] ) ? (int) $input['id'] : -1;

		if ( ! array_key_exists( $location, get_registered_nav_menus() ) ) {
			return new WP_Error( 'wee_builder_bad_location', __( 'Unknown theme location. Use list-menus for the locations.', 'wee-builder' ), array( 'status' => 400 ) );
		}
		if ( $id > 0 && ! is_nav_menu( $id ) ) {
			return new WP_Error( 'wee_builder_menu_not_found', __( 'Menu not found.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		if ( $id < 0 ) {
			return new WP_Error( 'wee_builder_menu_id', __( 'Pass a menu id, or 0 to empty the location.', 'wee-builder' ), array( 'status' => 400 ) );
		}
		if ( empty( $input['confirm_live'] ) ) {
			return self::live_error();
		}

		$locations = get_nav_menu_locations();
		if ( 0 === $id ) {
			unset( $locations[ $location ] );
		} else {
			$locations[ $location ] = $id;
		}
		set_theme_mod( 'nav_menu_locations', $locations );

		return array( 'location' => $location, 'id' => $id );
	}

	/**
	 * Clean raw items into the internal form; drops what is invalid.
	 *
	 * @param array<mixed> $raw      Raw items.
	 * @param int          $depth    Current depth (1 = top).
	 * @param int          $count    Items kept so far (by reference).
	 * @param string[]     $warnings Warnings (by reference).
	 * @return array<int,array<string,mixed>>
	 */
	public static function clean( array $raw, int $depth, int &$count, array &$warnings ): array {
		$out = array();

		foreach ( $raw as $item ) {
			if ( $count >= self::MAX_ITEMS ) {
				$warnings[] = sprintf( 'Only the first %d items were kept.', self::MAX_ITEMS );
				break;
			}
			if ( ! is_array( $item ) ) {
				continue;
			}
			$title = isset( $item['title'] ) && is_string( $item['title'] ) ? trim( sanitize_text_field( $item['title'] ) ) : '';
			if ( '' === $title ) {
				$warnings[] = 'An item without a title was dropped.';
				continue;
			}

			$clean = array( 'title' => $title, 'target' => isset( $item['target'] ) && '_blank' === $item['target'] ? '_blank' : '', 'classes' => array() );

			if ( isset( $item['page_id'] ) && (int) $item['page_id'] > 0 ) {
				$post = get_post( (int) $item['page_id'] );
				if ( ! $post instanceof WP_Post || 'trash' === $post->post_status ) {
					$warnings[] = sprintf( 'Item "%s": page %d not found, dropped.', $title, (int) $item['page_id'] );
					continue;
				}
				$clean += array( 'type' => 'post_type', 'object' => $post->post_type, 'object_id' => $post->ID, 'url' => '' );
			} else {
				$url = isset( $item['url'] ) && is_string( $item['url'] ) ? trim( $item['url'] ) : '';
				$ok  = '' !== $url ? esc_url_raw( $url, array( 'http', 'https', 'mailto', 'tel' ) ) : '';
				if ( '' === $ok && 0 !== strpos( $url, '#' ) ) {
					$warnings[] = sprintf( 'Item "%s": the link is missing or not allowed, dropped.', $title );
					continue;
				}
				$clean += array( 'type' => 'custom', 'object' => 'custom', 'object_id' => 0, 'url' => '' !== $ok ? $ok : $url );
			}

			++$count;
			$children = array();
			if ( isset( $item['children'] ) && is_array( $item['children'] ) && array() !== $item['children'] ) {
				if ( $depth >= self::MAX_DEPTH ) {
					$warnings[] = sprintf( 'Item "%s": sub-items beyond %d levels were dropped.', $title, self::MAX_DEPTH );
				} else {
					$children = self::clean( $item['children'], $depth + 1, $count, $warnings );
				}
			}
			$clean['children'] = $children;
			$out[]             = $clean;
		}

		return $out;
	}

	/**
	 * Create nav menu items for clean items.
	 *
	 * @param int                           $menu_id Menu.
	 * @param array<int,array<string,mixed>> $items   Clean items.
	 * @param int                           $parent  Parent menu item id.
	 * @return true|WP_Error
	 */
	private static function build( int $menu_id, array $items, int $parent = 0 ): bool|WP_Error {
		$pos = 0;

		foreach ( $items as $item ) {
			$args = array(
				'menu-item-title'     => (string) $item['title'],
				'menu-item-status'    => 'publish',
				'menu-item-parent-id' => $parent,
				'menu-item-position'  => ++$pos,
				'menu-item-target'    => (string) ( $item['target'] ?? '' ),
				'menu-item-classes'   => implode( ' ', array_map( 'sanitize_html_class', (array) ( $item['classes'] ?? array() ) ) ),
				'menu-item-type'      => (string) $item['type'],
			);
			if ( 'custom' === $item['type'] ) {
				$args['menu-item-url'] = (string) $item['url'];
			} else {
				$args['menu-item-object']    = (string) $item['object'];
				$args['menu-item-object-id'] = (int) $item['object_id'];
			}

			$new = wp_update_nav_menu_item( $menu_id, 0, $args );
			if ( $new instanceof WP_Error ) {
				return $new;
			}
			if ( ! empty( $item['children'] ) ) {
				$sub = self::build( $menu_id, $item['children'], (int) $new );
				if ( $sub instanceof WP_Error ) {
					return $sub;
				}
			}
		}

		return true;
	}

	/**
	 * Delete all items of a menu.
	 */
	private static function clear( int $menu_id ): void {
		$items = wp_get_nav_menu_items( $menu_id );
		foreach ( is_array( $items ) ? $items : array() as $item ) {
			wp_delete_post( (int) $item->ID, true );
		}
	}

	/**
	 * The items of a menu as nested clean items.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function export( int $menu_id ): array {
		return self::nest( wp_get_nav_menu_items( $menu_id ) );
	}

	/**
	 * Nest a flat menu item list.
	 *
	 * @param mixed $flat Items from wp_get_nav_menu_items().
	 * @return array<int,array<string,mixed>>
	 */
	private static function nest( mixed $flat ): array {
		$nodes   = array();
		$parents = array();

		foreach ( is_array( $flat ) ? $flat : array() as $it ) {
			$id             = (int) $it->ID;
			$parents[ $id ] = (int) $it->menu_item_parent;
			$nodes[ $id ]   = array(
				'id'        => $id,
				'title'     => (string) $it->title,
				'url'       => (string) $it->url,
				'type'      => 'custom' === $it->type ? 'custom' : 'post_type',
				'object'    => (string) $it->object,
				'object_id' => 'custom' === $it->type ? 0 : (int) $it->object_id,
				'target'    => (string) $it->target,
				'classes'   => array_values( array_filter( (array) $it->classes, 'strlen' ) ),
				'children'  => array(),
			);
		}

		$root = array();
		foreach ( $nodes as $id => $_ ) {
			$parent = $parents[ $id ];
			if ( $parent > 0 && isset( $nodes[ $parent ] ) ) {
				$nodes[ $parent ]['children'][] = &$nodes[ $id ];
			} else {
				$root[] = &$nodes[ $id ];
			}
		}

		return json_decode( (string) wp_json_encode( $root ), true ) ?: array();
	}

	private static function in_location( int $menu_id ): bool {
		return in_array( $menu_id, array_map( 'intval', get_nav_menu_locations() ), true );
	}

	private static function live_error(): WP_Error {
		return new WP_Error( 'wee_builder_confirm_live', __( 'This menu is live on the site. Ask the site owner, then call again with confirm_live: true.', 'wee-builder' ), array( 'status' => 409 ) );
	}

	/**
	 * @param mixed $input Input.
	 */
	private static function menu( mixed $input ): \WP_Term|WP_Error {
		$id   = is_array( $input ) && isset( $input['id'] ) ? (int) $input['id'] : 0;
		$menu = $id > 0 ? wp_get_nav_menu_object( $id ) : false;

		return $menu ? $menu : new WP_Error( 'wee_builder_menu_not_found', __( 'Menu not found.', 'wee-builder' ), array( 'status' => 404 ) );
	}
}
