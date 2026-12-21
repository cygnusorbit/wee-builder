<?php
/**
 * Abilities (MCP phase 7): the safety layer for every Wee-Builder and
 * WeellooW ability.
 *
 * - On/off switch for AI access (Settings > AI). When off, no ability of
 *   ours is registered, so MCP clients cannot see or call any of them.
 * - Activity log: every ability that changes something (not read-only)
 *   is recorded with time, user, name, result and a short summary (never
 *   the whole input, never trees, never anything that looks like a secret).
 *   The last 200 entries are kept.
 * - wee-builder/get-activity-log reads the log (manage_options).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

defined( 'ABSPATH' ) || exit;

final class Guard {

	public const OPTION = 'wee_builder_ai_access';
	public const LOG    = 'wee_builder_ai_log';
	public const MAX    = 200;

	/**
	 * Hook the log and the log ability.
	 */
	public static function hooks(): void {
		if ( false === has_action( 'wp_after_execute_ability', array( self::class, 'record' ) ) ) {
			add_action( 'wp_after_execute_ability', array( self::class, 'record' ), 10, 3 );
		}
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	/**
	 * Is AI access on? Default on; a person can switch it off.
	 */
	public static function enabled(): bool {
		$on = '0' !== (string) get_option( self::OPTION, '1' );

		/**
		 * Filter whether AI abilities are available.
		 *
		 * @param bool $on Whether they are.
		 */
		return (bool) apply_filters( 'wee_builder_ai_access', $on );
	}

	/**
	 * Is this one of our abilities?
	 */
	public static function ours( string $name ): bool {
		return 0 === strpos( $name, 'wee-builder/' ) || 0 === strpos( $name, 'weelloow/' ) || 0 === strpos( $name, 'wee-white-label/' );
	}

	/**
	 * `wp_after_execute_ability`: log writes.
	 *
	 * @param mixed $name   Ability name.
	 * @param mixed $input  Input.
	 * @param mixed $result Result.
	 */
	public static function record( mixed $name = '', mixed $input = null, mixed $result = null ): void {
		if ( ! is_string( $name ) || ! self::ours( $name ) || ! function_exists( 'wp_get_ability' ) ) {
			return;
		}
		$ability = wp_get_ability( $name );
		if ( ! $ability ) {
			return;
		}
		$meta = $ability->get_meta();
		if ( ! empty( $meta['annotations']['readonly'] ) ) {
			return;
		}

		$log = get_option( self::LOG, array() );
		$log = is_array( $log ) ? $log : array();
		array_unshift(
			$log,
			array(
				't'       => time(),
				'user'    => get_current_user_id(),
				'ability' => $name,
				'ok'      => ! is_wp_error( $result ),
				'error'   => is_wp_error( $result ) ? $result->get_error_code() : '',
				'summary' => self::summary( $input ),
			)
		);
		update_option( self::LOG, array_slice( $log, 0, self::MAX ), false );
	}

	/**
	 * A short, safe description of an input.
	 *
	 * @param mixed $input Input.
	 */
	public static function summary( mixed $input ): string {
		if ( ! is_array( $input ) ) {
			return '';
		}
		$parts = array();
		foreach ( $input as $key => $value ) {
			$key = (string) $key;
			if ( 'tree' === $key || 1 === preg_match( '/(secret|token|password|passwd|api[_-]?key|private[_-]?key)/i', $key ) ) {
				$parts[] = $key . '=…';
			} elseif ( is_scalar( $value ) ) {
				$parts[] = $key . '=' . ( is_bool( $value ) ? ( $value ? 'true' : 'false' ) : mb_substr( (string) $value, 0, 40 ) );
			} else {
				$parts[] = $key . '=[' . ( is_array( $value ) ? count( $value ) : 'object' ) . ']';
			}
		}

		return mb_substr( implode( ', ', $parts ), 0, 200 );
	}

	/**
	 * The log, newest first.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function entries( int $limit = 50 ): array {
		$log = get_option( self::LOG, array() );

		return array_slice( is_array( $log ) ? array_values( $log ) : array(), 0, max( 1, min( self::MAX, $limit ) ) );
	}

	/**
	 * `wee_builder_abilities` callback: the log ability.
	 *
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();

		$defs['wee-builder/get-activity-log'] = array(
			'label'               => __( 'Get AI activity log', 'wee-builder' ),
			'description'         => __( 'Returns the most recent changes made through abilities: time, user, ability, result and a short summary. Needs manage_options.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array( 'limit' => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => self::MAX ) ),
				'additionalProperties' => false,
				'default'              => array(),
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => static fn( $input = null ) => array( 'entries' => self::entries( is_array( $input ) && isset( $input['limit'] ) ? (int) $input['limit'] : 50 ) ),
			'permission_callback' => static fn() => current_user_can( 'manage_options' ),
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
}
