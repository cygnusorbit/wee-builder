<?php
/**
 * Editability check: what in a document tree could not be edited with the builder's panel. wee-patch-441.
 *
 * Problems, each with the node path (root[0].children[1]), the type and a plain message:
 * - unknown-type    the element type is not registered (the node and its children would be dropped);
 * - orphan-content  a `content` key that has no panel field on that element (no way to edit it);
 * - style / effect  a style property or `advanced.fx` setting the sanitizer would drop.
 *
 * Used by the `check-editability` ability and by `strict: true` on the save abilities.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Model;

use WeeBuilder\Abilities\WriteAbilities;
use WeeBuilder\Elements\Registry;

defined( 'ABSPATH' ) || exit;

final class Editability {

	/**
	 * Most problems returned.
	 */
	public const MAX_PROBLEMS = 200;

	/**
	 * @param array<mixed> $root Raw `root` node list.
	 * @return array{checked:int,problems:array<int,array<string,string>>}
	 */
	public static function check( array $root ): array {
		$state = array(
			'checked'  => 0,
			'problems' => array(),
		);
		self::walk( $root, 'root', Registry::instance(), new Sanitizer(), self::fx_fields(), $state, 0 );

		return $state;
	}

	/**
	 * Declared effect fields: key => field definition.
	 *
	 * @return array<string,array<string,mixed>>
	 */
	public static function fx_fields(): array {
		$out = array();
		foreach ( NodeFeatures::sections() as $section ) {
			if ( is_array( $section ) && isset( $section['fields'] ) && is_array( $section['fields'] ) ) {
				foreach ( $section['fields'] as $key => $field ) {
					$out[ (string) $key ] = is_array( $field ) ? $field : array();
				}
			}
		}

		return $out;
	}

	/**
	 * @param array<mixed>                      $nodes    Raw nodes.
	 * @param string                            $path     Path of the list.
	 * @param Registry                          $registry Registry.
	 * @param Sanitizer                         $san      Sanitizer.
	 * @param array<string,array<string,mixed>> $fx       Declared effects.
	 * @param array<string,mixed>               $state    Result being built.
	 * @param int                               $depth    Depth guard.
	 */
	private static function walk( array $nodes, string $path, Registry $registry, Sanitizer $san, array $fx, array &$state, int $depth ): void {
		if ( $depth > Tree::MAX_DEPTH + 2 ) {
			return;
		}

		foreach ( array_values( $nodes ) as $i => $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}

			$here = $path . '[' . $i . ']';
			$type = isset( $node['type'] ) && is_string( $node['type'] ) ? $node['type'] : '';
			++$state['checked'];

			$element = '' !== $type ? $registry->get( $type ) : null;
			if ( null === $element ) {
				self::add( $state, $here, $type, 'unknown-type', sprintf( 'Element type "%s" is not registered, so this node and its children would be dropped.', $type ) );
				continue;
			}

			$keys = array();
			foreach ( $element->field_schema() as $field ) {
				if ( isset( $field['key'] ) && is_string( $field['key'] ) ) {
					$keys[ $field['key'] ] = true;
				}
			}
			$content = isset( $node['content'] ) && is_array( $node['content'] ) ? $node['content'] : array();
			foreach ( array_keys( $content ) as $key ) {
				if ( ! isset( $keys[ (string) $key ] ) ) {
					self::add( $state, $here, $type, 'orphan-content', sprintf( 'Content "%s" has no panel field on "%s", so it cannot be edited and would be dropped.', (string) $key, $type ) );
				}
			}

			$found = array();
			WriteAbilities::node_dropped( $node, $san, $fx, $found );
			foreach ( array_keys( $found ) as $message ) {
				self::add( $state, $here, $type, str_starts_with( (string) $message, 'Effect' ) ? 'effect' : 'style', (string) $message );
			}

			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				self::walk( $node['children'], $here . '.children', $registry, $san, $fx, $state, $depth + 1 );
			}
		}
	}

	/**
	 * @param array<string,mixed> $state   Result.
	 * @param string              $path    Node path.
	 * @param string              $type    Element type.
	 * @param string              $kind    Problem kind.
	 * @param string              $message Message.
	 */
	private static function add( array &$state, string $path, string $type, string $kind, string $message ): void {
		if ( count( $state['problems'] ) >= self::MAX_PROBLEMS ) {
			return;
		}
		$state['problems'][] = array(
			'path'    => $path,
			'type'    => $type,
			'kind'    => $kind,
			'message' => $message,
		);
	}
}
