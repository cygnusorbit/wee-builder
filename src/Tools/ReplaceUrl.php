<?php
/**
 * Replace one URL with another in the database, keeping serialized and JSON data valid. Patch 1352.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Tools;

defined( 'ABSPATH' ) || exit;

final class ReplaceUrl {

	public static function valid( string $from, string $to ): bool {
		return 1 === preg_match( '#^https?://[^\s"\'<>]{3,}$#i', $from ) && 1 === preg_match( '#^https?://[^\s"\'<>]{3,}$#i', $to ) && $from !== $to;
	}

	/** @return int Number of database values changed. */
	public static function run( string $from, string $to ): int {
		global $wpdb;

		// Plain text and the JSON-escaped form used inside saved designs.
		$pairs  = array(
			$from                              => $to,
			str_replace( '/', '\/', $from )    => str_replace( '/', '\/', $to ),
		);
		$tables = array(
			array( $wpdb->posts, 'ID', array( 'post_content', 'post_excerpt' ), '' ),
			array( $wpdb->postmeta, 'meta_id', array( 'meta_value' ), '' ),
			array( $wpdb->termmeta, 'meta_id', array( 'meta_value' ), '' ),
			array( $wpdb->usermeta, 'umeta_id', array( 'meta_value' ), '' ),
			array( $wpdb->options, 'option_id', array( 'option_value' ), " AND option_name NOT IN ('home','siteurl') AND option_name NOT LIKE '\\_transient\\_%' AND option_name NOT LIKE '\\_site\\_transient\\_%'" ),
		);
		$count  = 0;

		foreach ( $tables as list( $table, $id, $columns, $where ) ) {
			foreach ( $columns as $column ) {
				// One pass per column, so a new address that contains the old one is not replaced twice.
				list( $plain, $json ) = array_map(
					static function ( $s ) use ( $wpdb ) {
						return '%' . $wpdb->esc_like( (string) $s ) . '%';
					},
					array_keys( $pairs )
				);
				$rows = $wpdb->get_results( $wpdb->prepare( "SELECT {$id} AS id, {$column} AS v FROM {$table} WHERE ({$column} LIKE %s OR {$column} LIKE %s)", $plain, $json ) . $where ); // phpcs:ignore WordPress.DB

				foreach ( (array) $rows as $row ) {
					$new = self::value( (string) $row->v, $pairs );

					if ( $new !== (string) $row->v ) {
						$count += (int) (bool) $wpdb->update( $table, array( $column => $new ), array( $id => $row->id ) ); // phpcs:ignore WordPress.DB
					}
				}
			}
		}

		wp_cache_flush();

		return $count;
	}

	/** @param array<string,string> $pairs Search => replace. */
	private static function value( string $raw, array $pairs ): string {
		if ( ! is_serialized( $raw ) ) {
			return strtr( $raw, $pairs );
		}

		$data = @unserialize( trim( $raw ), array( 'allowed_classes' => array( 'stdClass' ) ) ); // phpcs:ignore

		if ( false === $data && 'b:0;' !== trim( $raw ) ) {
			return $raw; // Broken data is left as it is.
		}

		$skip = false;
		$data = self::walk( $data, $pairs, $skip );

		return $skip ? $raw : serialize( $data ); // phpcs:ignore
	}

	/**
	 * @param mixed                $data  Value.
	 * @param array<string,string> $pairs Search => replace.
	 * @return mixed
	 */
	private static function walk( $data, array $pairs, bool &$skip ) {
		if ( is_string( $data ) ) {
			return self::value( $data, $pairs );
		}

		if ( is_array( $data ) ) {
			foreach ( $data as $k => $v ) {
				$data[ $k ] = self::walk( $v, $pairs, $skip );
			}
		} elseif ( $data instanceof \stdClass ) {
			foreach ( get_object_vars( $data ) as $k => $v ) {
				$data->$k = self::walk( $v, $pairs, $skip );
			}
		} elseif ( is_object( $data ) ) {
			$skip = true; // Objects of other classes are never rewritten.
		}

		return $data;
	}
}
