<?php
/**
 * Element locks: every registered element is audited so nothing can be saved that the panel cannot edit. wee-patch-443.
 *
 * Checks per element: valid field types, unique keys, select options, repeater item schema, defaults that have a panel
 * field and that the sanitizer keeps, known style groups, registered child types. Also builds the settings ledger
 * (fields, style groups, children) per element.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Model;

use WeeBuilder\Admin\EditorConfig;
use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;

defined( 'ABSPATH' ) || exit;

final class ElementLocks {

	/**
	 * Field types the sanitizer understands (plus layout-only pseudo types).
	 */
	public const FIELD_TYPES = array( 'text', 'textarea', 'richtext', 'select', 'toggle', 'number', 'url', 'image', 'icon', 'color', 'link', 'repeater', 'dimension', 'sides', 'font' );

	/**
	 * Pseudo types that only structure the panel.
	 */
	public const PSEUDO_TYPES = array( 'group', 'section' );

	/**
	 * Style groups the editor Style tab knows.
	 */
	public const STYLE_GROUPS = array( 'spacing', 'typography', 'color', 'background', 'border', 'size', 'flex', 'position', 'transform', 'effects', 'shadow', 'textfx', 'grid', 'align', 'navmenu', 'counter', 'icon' );

	/**
	 * @param string $only   One element type, or '' for all.
	 * @param bool   $ledger Also return the settings ledger.
	 * @return array{checked:int,ok:bool,problems:array<int,array<string,string>>,ledger:array<int,array<string,mixed>>}
	 */
	public static function audit( string $only = '', bool $ledger = false ): array {
		$elements = Registry::instance()->all();
		$types    = array();
		foreach ( $elements as $element ) {
			$types[ $element->type() ] = true;
		}

		$san      = new Sanitizer();
		$problems = array();
		$rows     = array();
		$checked  = 0;

		foreach ( $elements as $element ) {
			$type = $element->type();
			if ( '' !== $only && $only !== $type ) {
				continue;
			}
			++$checked;

			$schema = $element->field_schema();
			$keys   = array();
			self::fields( $schema, $type, '', $keys, $problems, $san );

			foreach ( array_keys( $element->content_defaults() ) as $key ) {
				if ( ! isset( $keys[ (string) $key ] ) ) {
					self::add( $problems, $type, 'orphan-default', sprintf( 'Default "%s" has no panel field, so it cannot be edited.', (string) $key ) );
				}
			}

			foreach ( $element->style_groups() as $group ) {
				if ( ! in_array( $group, self::STYLE_GROUPS, true ) ) {
					self::add( $problems, $type, 'style-group', sprintf( 'Style group "%s" is not known to the Style tab.', (string) $group ) );
				}
			}

			$children = $element->allowed_children();
			if ( is_array( $children ) ) {
				foreach ( $children as $child ) {
					if ( Element::ANY !== $child && ! isset( $types[ $child ] ) ) {
						self::add( $problems, $type, 'child-type', sprintf( 'Allowed child "%s" is not a registered element.', (string) $child ) );
					}
				}
			}

			$wrapper = $element->child_wrapper();
			if ( null !== $wrapper && ! isset( $types[ $wrapper ] ) ) {
				self::add( $problems, $type, 'child-type', sprintf( 'Child wrapper "%s" is not a registered element.', $wrapper ) );
			}

			if ( $ledger ) {
				$fields = array();
				foreach ( $schema as $field ) {
					if ( isset( $field['key'] ) ) {
						$fields[] = array(
							'key'   => (string) $field['key'],
							'label' => (string) ( $field['label'] ?? '' ),
							'type'  => (string) ( $field['type'] ?? '' ),
						);
					}
				}
				$rows[] = array(
					'type'         => $type,
					'label'        => $element->label(),
					'category'     => $element->category(),
					'fields'       => $fields,
					'style_groups' => EditorConfig::style_groups_for( $element ),
					'children'     => null === $children ? null : array_values( array_map( 'strval', $children ) ),
				);
			}
		}

		if ( '' !== $only && 0 === $checked ) {
			self::add( $problems, $only, 'unknown-type', 'Element type is not registered.' );
		}

		return array(
			'checked'  => $checked,
			'ok'       => array() === $problems,
			'problems' => $problems,
			'ledger'   => $rows,
		);
	}

	/**
	 * @param array<int,array<string,mixed>> $schema   Fields.
	 * @param string                         $type     Element type.
	 * @param string                         $prefix   Key prefix for repeater items.
	 * @param array<string,bool>             $keys     Keys found (top level only).
	 * @param array<int,array<string,string>> $problems Problems.
	 * @param Sanitizer                      $san      Sanitizer.
	 */
	private static function fields( array $schema, string $type, string $prefix, array &$keys, array &$problems, Sanitizer $san ): void {
		$seen = array();

		foreach ( $schema as $i => $field ) {
			$ftype = isset( $field['type'] ) && is_string( $field['type'] ) ? $field['type'] : '';
			if ( in_array( $ftype, self::PSEUDO_TYPES, true ) ) {
				continue;
			}

			$key   = isset( $field['key'] ) && is_string( $field['key'] ) ? $field['key'] : '';
			$where = $prefix . ( '' !== $key ? $key : '#' . $i );

			if ( '' === $key ) {
				self::add( $problems, $type, 'field', sprintf( 'Field %s has no key.', $where ) );
				continue;
			}
			if ( isset( $seen[ $key ] ) ) {
				self::add( $problems, $type, 'field', sprintf( 'Field "%s" is declared twice.', $where ) );
			}
			$seen[ $key ] = true;
			if ( '' === $prefix ) {
				$keys[ $key ] = true;
			}

			if ( ! in_array( $ftype, self::FIELD_TYPES, true ) ) {
				self::add( $problems, $type, 'field-type', sprintf( 'Field "%s" has type "%s", which the sanitizer does not keep.', $where, $ftype ) );
				continue;
			}
			if ( '' === trim( (string) ( $field['label'] ?? '' ) ) ) {
				self::add( $problems, $type, 'field', sprintf( 'Field "%s" has no label.', $where ) );
			}

			if ( 'select' === $ftype && ( ! isset( $field['options'] ) || ! is_array( $field['options'] ) || array() === $field['options'] ) ) {
				self::add( $problems, $type, 'field', sprintf( 'Select "%s" has no options.', $where ) );
			}

			if ( 'repeater' === $ftype ) {
				if ( ! isset( $field['item_schema'] ) || ! is_array( $field['item_schema'] ) || array() === $field['item_schema'] ) {
					self::add( $problems, $type, 'field', sprintf( 'Repeater "%s" has no item_schema.', $where ) );
				} else {
					$inner = array();
					self::fields( $field['item_schema'], $type, $where . '.', $inner, $problems, $san );
				}
				continue;
			}

			// wee-patch-444: an empty default means "unset" and loses nothing.
			if ( array_key_exists( 'default', $field ) && '' !== $field['default'] && null !== $field['default'] ) {
				$sentinel = "\0wee-sentinel";
				if ( $sentinel === $san->field( $field, $field['default'], $sentinel ) ) {
					self::add( $problems, $type, 'default-dropped', sprintf( 'Default of "%s" is not accepted by its own field and would be dropped.', $where ) );
				}
			}
		}
	}

	/**
	 * @param array<int,array<string,string>> $problems Problems.
	 * @param string                          $type     Element type.
	 * @param string                          $kind     Kind.
	 * @param string                          $message  Message.
	 */
	private static function add( array &$problems, string $type, string $kind, string $message ): void {
		$problems[] = array(
			'type'    => $type,
			'kind'    => $kind,
			'message' => $message,
		);
	}
}
