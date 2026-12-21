<?php
/**
 * Abilities: basic site settings. wee-patch-435.
 *
 * - wee-builder/get-site-settings
 * - wee-builder/update-site-settings   dry_run previews; the previous values are kept once
 * - wee-builder/restore-site-settings
 *
 * Only a short allow-list of core options is reachable. Needs `manage_options`.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Abilities;

use WP_Error;

defined( 'ABSPATH' ) || exit;

final class SiteAbilities {

	public const PREV = 'wee_site_settings_prev';

	/**
	 * Allowed options: key => type.
	 */
	private const FIELDS = array(
		'blogname'           => 'text',
		'blogdescription'    => 'text',
		'show_on_front'      => 'front',
		'page_on_front'      => 'page',
		'page_for_posts'     => 'page',
		'posts_per_page'     => 'perpage',
		'permalink_structure' => 'permalink',
		'timezone_string'    => 'timezone',
	);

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
		$meta = static fn( bool $readonly, bool $destructive, bool $idempotent ): array => array(
			'annotations' => array( 'readonly' => $readonly, 'destructive' => $destructive, 'idempotent' => $idempotent ),
		);
		$perm = array( self::class, 'can_manage' );

		$defs['wee-builder/get-site-settings']     = array(
			'label'               => __( 'Get site settings', 'wee-builder' ),
			'description'         => __( 'Returns site title, tagline, front page setup, posts per page, permalink structure and timezone.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'additionalProperties' => false, 'default' => array() ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'get_settings' ),
			'permission_callback' => $perm,
			'meta'                => $meta( true, false, true ),
		);
		$defs['wee-builder/update-site-settings']  = array(
			'label'               => __( 'Update site settings', 'wee-builder' ),
			'description'         => __( 'Changes site settings: { settings: { blogname, blogdescription, show_on_front ("posts"|"page"), page_on_front (page id), page_for_posts (page id), posts_per_page, permalink_structure (e.g. "/%postname%/"), timezone_string } }. Invalid values are listed in warnings and not saved. dry_run previews. The previous values are kept once (restore-site-settings).', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'settings' => array( 'type' => 'object', 'additionalProperties' => true ),
					'dry_run'  => array( 'type' => 'boolean' ),
				),
				'required'             => array( 'settings' ),
				'additionalProperties' => false,
			),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'update_settings' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, true ),
		);
		$defs['wee-builder/restore-site-settings'] = array(
			'label'               => __( 'Restore site settings', 'wee-builder' ),
			'description'         => __( 'Undoes the last update-site-settings.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'additionalProperties' => false, 'default' => array() ),
			'output_schema'       => $any,
			'execute_callback'    => array( self::class, 'restore_settings' ),
			'permission_callback' => $perm,
			'meta'                => $meta( false, true, true ),
		);

		return $defs;
	}

	/**
	 * @return array<string,string>
	 */
	private static function current(): array {
		$out = array();
		foreach ( array_keys( self::FIELDS ) as $key ) {
			$out[ $key ] = (string) get_option( $key, '' );
		}

		return $out;
	}

	/**
	 * @return array<string,mixed>
	 */
	public static function get_settings(): array {
		return array( 'settings' => self::current(), 'fields' => self::FIELDS );
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function update_settings( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$given = isset( $input['settings'] ) && is_array( $input['settings'] ) ? $input['settings'] : array();
		if ( array() === $given ) {
			return new WP_Error( 'wee_builder_no_values', __( 'Pass `settings` with at least one key.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$now     = self::current();
		$accept  = array();
		$changes = array();
		$warn    = array();

		foreach ( $given as $key => $raw ) {
			$key = (string) $key;
			if ( ! isset( self::FIELDS[ $key ] ) ) {
				$warn[] = sprintf( 'Unknown setting "%s" ignored.', $key );
				continue;
			}
			if ( ! is_scalar( $raw ) ) {
				$warn[] = sprintf( 'Setting "%s" needs a single value.', $key );
				continue;
			}
			$value = self::clean( self::FIELDS[ $key ], (string) $raw );
			if ( null === $value ) {
				$warn[] = sprintf( 'Setting "%s": "%s" is not valid and was not saved.', $key, (string) $raw );
				continue;
			}
			$accept[ $key ] = $value;
			if ( $now[ $key ] !== $value ) {
				$changes[] = array( 'setting' => $key, 'from' => $now[ $key ], 'to' => $value );
			}
		}

		$result = array( 'changes' => $changes, 'warnings' => $warn );
		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true ) + $result;
		}
		if ( array() === $changes ) {
			return $result + array( 'saved' => false );
		}

		update_option( self::PREV, $now, false );
		self::write( $accept );

		return $result + array( 'saved' => true );
	}

	/**
	 * @return array<string,mixed>|WP_Error
	 */
	public static function restore_settings(): array|WP_Error {
		$prev = get_option( self::PREV, null );
		if ( ! is_array( $prev ) ) {
			return new WP_Error( 'wee_builder_no_previous', __( 'There is nothing to restore.', 'wee-builder' ), array( 'status' => 404 ) );
		}
		$clean = array();
		foreach ( $prev as $key => $value ) {
			if ( isset( self::FIELDS[ $key ] ) && is_string( $value ) ) {
				$clean[ $key ] = $value;
			}
		}
		self::write( $clean );
		delete_option( self::PREV );

		return array( 'restored' => true, 'settings' => self::current() );
	}

	/**
	 * @param array<string,string> $values Clean values.
	 */
	private static function write( array $values ): void {
		foreach ( $values as $key => $value ) {
			if ( 'permalink_structure' === $key ) {
				global $wp_rewrite;
				$wp_rewrite->set_permalink_structure( $value );
				$wp_rewrite->flush_rules( false );
				continue;
			}
			update_option( $key, in_array( self::FIELDS[ $key ] ?? '', array( 'page', 'perpage' ), true ) ? (int) $value : $value );
		}
	}

	private static function clean( string $type, string $raw ): ?string {
		$raw = trim( $raw );

		switch ( $type ) {
			case 'text':
				return sanitize_text_field( $raw );
			case 'front':
				return in_array( $raw, array( 'posts', 'page' ), true ) ? $raw : null;
			case 'page':
				if ( '0' === $raw || '' === $raw ) {
					return '0';
				}
				$post = ctype_digit( $raw ) ? get_post( (int) $raw ) : null;
				return $post && 'page' === $post->post_type && 'publish' === $post->post_status ? (string) $post->ID : null;
			case 'perpage':
				return ctype_digit( $raw ) && (int) $raw >= 1 && (int) $raw <= 100 ? $raw : null;
			case 'permalink':
				return '' === $raw || 1 === preg_match( '#\A/[A-Za-z0-9%/_-]*(%[a-z_]+%[A-Za-z0-9%/_-]*)*/?\z#', $raw ) ? $raw : null;
			case 'timezone':
				return '' === $raw || in_array( $raw, timezone_identifiers_list(), true ) ? $raw : null;
		}

		return null;
	}
}
