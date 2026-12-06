<?php
/**
 * Layout presets: ready-made column rows for "add container" (data only).
 *
 * all() lists the presets in panel order as
 * `['key' => '1_2-1_2', 'label' => '1/2 + 1/2', 'columns' => ['1_2', '1_2']]`.
 * The fractions of every preset add up to exactly 1. The same list lives in
 * `tests/fixtures/layout/presets.json` and in the editor twin
 * `src/editor/model/layoutPresets.js`; PHPUnit and Jest both compare their
 * copy with that fixture.
 *
 * build( key ) returns a new container node with one empty column per
 * fraction. New ids are random `n_<8 hex>` (like ids made in the editor);
 * pass an id factory for deterministic ids in tests. Model\Tree keeps these
 * ids and fills in the content defaults when the document is saved.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Model;

defined( 'ABSPATH' ) || exit;

final class LayoutPresets {

	/**
	 * Presets in panel order: key => fractions.
	 *
	 * @var array<string,string[]>
	 */
	private const PRESETS = array(
		'1_1'                 => array( '1_1' ),
		'1_2-1_2'             => array( '1_2', '1_2' ),
		'1_3-1_3-1_3'         => array( '1_3', '1_3', '1_3' ),
		'1_4-1_4-1_4-1_4'     => array( '1_4', '1_4', '1_4', '1_4' ),
		'2_3-1_3'             => array( '2_3', '1_3' ),
		'1_3-2_3'             => array( '1_3', '2_3' ),
		'1_4-1_2-1_4'         => array( '1_4', '1_2', '1_4' ),
		'1_5-1_5-1_5-1_5-1_5' => array( '1_5', '1_5', '1_5', '1_5', '1_5' ),
		'1_4-3_4'             => array( '1_4', '3_4' ),
		'3_4-1_4'             => array( '3_4', '1_4' ),
	);

	/**
	 * All presets in order.
	 *
	 * @return array<int,array{key:string,label:string,columns:string[]}>
	 */
	public static function all(): array {
		$out = array();

		foreach ( self::PRESETS as $key => $columns ) {
			$out[] = array(
				'key'     => $key,
				'label'   => self::label( $columns ),
				'columns' => $columns,
			);
		}

		return $out;
	}

	/**
	 * Fractions of a preset, or null for an unknown key.
	 *
	 * @param string $key Preset key.
	 * @return string[]|null
	 */
	public static function columns( string $key ): ?array {
		return self::PRESETS[ $key ] ?? null;
	}

	/**
	 * A new container node with empty columns for a preset; [] for an
	 * unknown key.
	 *
	 * @param string        $key        Preset key.
	 * @param callable|null $id_factory Returns a new id per call (default random).
	 * @return array<string,mixed>
	 */
	public static function build( string $key, ?callable $id_factory = null ): array {
		$columns = self::columns( $key );

		if ( null === $columns ) {
			return array();
		}

		$id_factory = $id_factory ?? array( self::class, 'random_id' );
		$advanced   = array(
			'hideOn'   => array(),
			'cssId'    => '',
			'cssClass' => '',
		);
		$container  = array(
			'id'       => (string) $id_factory(),
			'type'     => 'container',
			'content'  => array(),
			'style'    => array(),
			'advanced' => $advanced,
			'children' => array(),
		);

		foreach ( $columns as $width ) {
			$container['children'][] = array(
				'id'       => (string) $id_factory(),
				'type'     => 'column',
				'content'  => array( 'width' => $width ),
				'style'    => array(),
				'advanced' => $advanced,
				'children' => array(),
			);
		}

		return $container;
	}

	/**
	 * A random node id `n_<8 hex>`.
	 */
	public static function random_id(): string {
		return 'n_' . bin2hex( random_bytes( 4 ) );
	}

	/**
	 * Label from fractions: `1/2 + 1/2`.
	 *
	 * @param string[] $columns Fractions.
	 */
	private static function label( array $columns ): string {
		return implode( ' + ', array_map( static fn ( string $f ): string => str_replace( '_', '/', $f ), $columns ) );
	}
}
