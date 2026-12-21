<?php
/**
 * Ability: wee-builder/check-editability. wee-patch-441.
 *
 * Reads a tree (`tree`), a page (`id`) or a saved template (`template_id`) and lists everything that
 * could not be edited in the builder panel. Read-only. Run it before saving a built or cloned page;
 * `strict: true` on create-page, save-page and save-template does the same and refuses the save.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Abilities;

use WeeBuilder\Model\Editability;
use WeeBuilder\Model\ElementLocks;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class EditabilityAbilities {

	/**
	 * Add the definition to the abilities filter.
	 */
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

		$defs['wee-builder/check-editability'] = array(
			'label'               => __( 'Check editability', 'wee-builder' ),
			'description'         => __( 'Lists what in a tree could not be edited in the builder panel: unknown element types, content keys with no panel field, and style or effect settings the sanitizer would drop, each with its node path. Pass `tree`, a page `id` or a `template_id`. editable is true when there are no problems.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'tree'        => array( 'type' => 'object', 'properties' => array( 'root' => array( 'type' => 'array', 'items' => array( 'type' => 'object' ) ) ) ),
					'id'          => array( 'type' => 'integer', 'minimum' => 1 ),
					'template_id' => array( 'type' => 'integer', 'minimum' => 1 ),
				),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'check' ),
			'permission_callback' => array( Registry::class, 'can_use' ),
			'meta'                => array(
				'annotations' => array(
					'readonly'    => true,
					'destructive' => false,
					'idempotent'  => true,
				),
			),
		);

		// wee-patch-443
		$defs['wee-builder/audit-elements'] = array(
			'label'               => __( 'Audit elements', 'wee-builder' ),
			'description'         => __( 'Audits every registered element (or one `type`) for panel editability: field types the sanitizer keeps, unique keys, select options, repeater schemas, defaults with a panel field, known style groups and registered child types. Pass `ledger: true` for the settings ledger: each element\'s fields, style groups and allowed children.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'type'   => array( 'type' => 'string', 'maxLength' => 60 ),
					'ledger' => array( 'type' => 'boolean', 'default' => false ),
				),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'audit' ),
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
	public static function check( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$tree  = null;

		if ( isset( $input['tree'] ) ) {
			$tree = $input['tree'];
		} elseif ( isset( $input['id'] ) ) {
			$page = ReadAbilities::get_page( array( 'id' => (int) $input['id'] ) );
			if ( $page instanceof WP_Error ) {
				return $page;
			}
			$tree = $page['tree'] ?? null;
		} elseif ( isset( $input['template_id'] ) ) {
			$tpl = ReadAbilities::get_template( array( 'id' => (int) $input['template_id'] ) );
			if ( $tpl instanceof WP_Error ) {
				return $tpl;
			}
			$tree = $tpl['template']['tree'] ?? null;
		}

		if ( ! is_array( $tree ) || ! isset( $tree['root'] ) || ! is_array( $tree['root'] ) ) {
			return new WP_Error( 'wee_builder_tree', __( 'Pass a tree ({ "root": [...] }), a page id or a template_id.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$result = Editability::check( $tree['root'] );

		return array(
			'editable' => array() === $result['problems'],
			'checked'  => $result['checked'],
			'problems' => $result['problems'],
		);
	}

	/**
	 * wee-patch-443.
	 *
	 * @param mixed $input Input.
	 * @return array<string,mixed>
	 */
	public static function audit( mixed $input = null ): array {
		$input  = is_array( $input ) ? $input : array();
		$type   = isset( $input['type'] ) && is_string( $input['type'] ) ? sanitize_key( $input['type'] ) : '';
		$ledger = ! empty( $input['ledger'] );

		return ElementLocks::audit( $type, $ledger );
	}
}
