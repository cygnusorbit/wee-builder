<?php
/**
 * Abilities: Extras (site-wide animation and effect settings). wee-patch-425.
 *
 * - wee-builder/get-extras
 * - wee-builder/update-extras    merge settings; dry_run previews; live save needs confirm_live
 * - wee-builder/restore-extras   undo the last update-extras
 *
 * Needs `manage_options` (same as the Extras screen). The previous value is kept
 * once in the option `wee_extras_prev`.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Abilities;

use WeeBuilder\Extras\Settings;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class ExtrasAbilities {

	public const PREV = 'wee_extras_prev';

	/**
	 * Add the definitions to the abilities filter.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	public static function can_manage(): bool {
		return current_user_can( 'manage_options' );
	}

	/**
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();
		$any  = array( 'type' => 'object', 'additionalProperties' => true );
		$live = array( 'type' => 'boolean', 'description' => 'Required to save: Extras change the live site for every visitor.' );
		$meta = static fn( bool $readonly, bool $destructive, bool $idempotent ): array => array(
			'annotations' => array(
				'readonly'    => $readonly,
				'destructive' => $destructive,
				'idempotent'  => $idempotent,
			),
		);
		$perm = array( self::class, 'can_manage' );

		$defs['wee-builder/get-extras']     = array(
			'label'               => __( 'Get Extras', 'wee-builder' ),
			'description'         => __( 'Returns the site-wide Extras settings (scroll rail, ruler, hero flight, rail typography), their defaults and the type of every field.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'additionalProperties' => false, 'default' => array() ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'get_extras' ),
			'permission_callback' => $perm,
			'meta'                => $meta( true, false, true ),
		);
		$defs['wee-builder/update-extras']  = array(
			'label'               => __( 'Update Extras', 'wee-builder' ),
			'description'         => __( 'Merges the given keys into the Extras settings (other keys stay). Unknown keys and values that had to be corrected are listed in warnings. dry_run previews. Saving changes the live site and needs confirm_live: true. The previous value is kept once (restore-extras).', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'extras'       => array( 'type' => 'object', 'additionalProperties' => true ),
					'dry_run'      => array( 'type' => 'boolean' ),
					'confirm_live' => $live,
				),
				'required'             => array( 'extras' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'update_extras' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, true ),
		);
		$defs['wee-builder/restore-extras'] = array(
			'label'               => __( 'Restore the previous Extras', 'wee-builder' ),
			'description'         => __( 'Undoes the last update-extras (swaps current and previous). Changes the live site: needs confirm_live: true.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'properties' => array( 'confirm_live' => $live ), 'additionalProperties' => false, 'default' => array() ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'restore_extras' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, false ),
		);

		return $defs;
	}

	/**
	 * @return array<string,mixed>
	 */
	public static function get_extras(): array {
		return array(
			'extras'   => Settings::get(),
			'defaults' => Settings::defaults(),
			'fields'   => self::fields(),
		);
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function update_extras( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$req   = isset( $input['extras'] ) && is_array( $input['extras'] ) ? $input['extras'] : array();

		if ( array() === $req ) {
			return new WP_Error( 'wee_builder_extras_empty', __( 'Pass `extras` with at least one setting.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$fields   = self::fields();
		$current  = Settings::get();
		$merged   = $current;
		$warnings = array();

		foreach ( $req as $key => $value ) {
			$key = (string) $key;
			if ( ! isset( $fields[ $key ] ) ) {
				$warnings[] = sprintf( 'Unknown setting "%s" was ignored.', $key );
				continue;
			}
			if ( ! is_scalar( $value ) && null !== $value ) {
				$warnings[] = sprintf( '"%s" needs a single value; ignored.', $key );
				continue;
			}
			// Numbers sent for text fields (font_size 12) are text for the sanitizer.
			if ( 'string' === $fields[ $key ] && ( is_int( $value ) || is_float( $value ) ) ) {
				$value = (string) $value;
			}
			$merged[ $key ] = null === $value ? Settings::defaults()[ $key ] : $value;
		}

		$clean   = Settings::sanitize( $merged );
		$changed = array();

		foreach ( array_keys( $fields ) as $key ) {
			if ( $clean[ $key ] !== $current[ $key ] ) {
				$changed[] = $key;
			}
			if ( ! array_key_exists( $key, $req ) || ! is_scalar( $req[ $key ] ) ) {
				continue;
			}
			if ( 'integer' === $fields[ $key ] && ! is_numeric( $req[ $key ] ) ) {
				$warnings[] = sprintf( '"%s" is not a plain number; it was set to %d.', $key, $clean[ $key ] );
			} elseif ( 'integer' === $fields[ $key ] && (int) $req[ $key ] !== $clean[ $key ] ) {
				$warnings[] = sprintf( '"%s" was out of range; it was set to %d.', $key, $clean[ $key ] );
			} elseif ( 'string' === $fields[ $key ] && trim( (string) $req[ $key ] ) !== (string) $clean[ $key ] ) {
				$warnings[] = sprintf( '"%s" is not an allowed value; it was dropped or corrected.', $key );
			}
		}

		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true, 'extras' => $clean, 'changed' => $changed, 'warnings' => $warnings );
		}
		if ( empty( $input['confirm_live'] ) ) {
			return self::live_error();
		}

		if ( array() !== $changed ) {
			update_option( self::PREV, $current, false );
			update_option( Settings::OPTION, $clean, false );
		}

		return array(
			'extras'      => Settings::get(),
			'changed'     => $changed,
			'warnings'    => $warnings,
			'can_restore' => is_array( get_option( self::PREV, null ) ),
		);
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function restore_extras( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$prev  = get_option( self::PREV, null );

		if ( ! is_array( $prev ) ) {
			return new WP_Error( 'wee_builder_no_previous', __( 'There is no earlier version of the Extras to restore.', 'wee-builder' ), array( 'status' => 409 ) );
		}
		if ( empty( $input['confirm_live'] ) ) {
			return self::live_error();
		}

		$current = Settings::get();
		update_option( Settings::OPTION, Settings::sanitize( $prev ), false );
		update_option( self::PREV, $current, false );

		return array( 'extras' => Settings::get(), 'can_restore' => true );
	}

	/**
	 * Setting key => boolean | integer | string.
	 *
	 * @return array<string,string>
	 */
	private static function fields(): array {
		$out = array();
		foreach ( Settings::defaults() as $key => $default ) {
			$out[ $key ] = is_bool( $default ) ? 'boolean' : ( is_int( $default ) ? 'integer' : 'string' );
		}

		return $out;
	}

	private static function live_error(): WP_Error {
		return new WP_Error( 'wee_builder_confirm_live', __( 'Extras change the live site. Ask the site owner, then call again with confirm_live: true.', 'wee-builder' ), array( 'status' => 409 ) );
	}
}
