<?php
/**
 * Abilities (MCP phase 4): change the site-wide design tokens.
 *
 * - wee-builder/update-tokens   merge (default) or replace colours, fonts, sizes, customFonts (wee-patch-437)
 * - wee-builder/restore-tokens  undo the last token save
 *
 * Needs `edit_theme_options` (like the editor's global styles screen). Values
 * go through Style\GlobalStyles::sanitize(); `warnings` lists items that were
 * dropped as invalid. Every save keeps an undo step (restore-tokens).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Abilities;

use WeeBuilder\Style\GlobalStyles;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class StyleAbilities {

	private const LISTS = array( 'colors', 'fonts', 'sizes' );

	/**
	 * Add the definitions to the abilities filter.
	 */
	public static function hooks(): void {
		if ( false === has_filter( 'wee_builder_abilities', array( self::class, 'add' ) ) ) {
			add_filter( 'wee_builder_abilities', array( self::class, 'add' ) );
		}
	}

	/**
	 * Same rule as the global styles REST route.
	 */
	public static function can_manage(): bool {
		return current_user_can( 'edit_theme_options' );
	}

	/**
	 * `wee_builder_abilities` callback.
	 *
	 * @param mixed $defs Definitions so far.
	 * @return array<string,array<string,mixed>>
	 */
	public static function add( mixed $defs ): array {
		$defs = is_array( $defs ) ? $defs : array();
		$item = array(
			'type'       => 'object',
			'properties' => array(
				'slug'  => array( 'type' => 'string' ),
				'name'  => array( 'type' => 'string' ),
				'value' => array( 'type' => 'string' ),
				'stack' => array( 'type' => 'string' ),
				'dark'  => array( 'type' => 'string' ),
			),
			'required'   => array( 'slug' ),
		);
		$list = array( 'type' => 'array', 'items' => $item );

		$defs['wee-builder/update-tokens']  = array(
			'label'               => __( 'Update design tokens', 'wee-builder' ),
			'description'         => __( 'Changes the site-wide colours (slug, name, value, optional dark), fonts (slug, name, stack) and sizes (slug, name, value). Items are merged by slug (added or changed); pass `replace: true` to replace a whole list, `remove` to delete slugs. Also `customFonts`: self-hosted @font-face files (name, weight, style, and woff2/woff/ttf/eot URLs), merged by name + weight + style; reference the family from a `fonts` token stack. Invalid fonts or URLs come back as warnings. Use dry_run to preview. Needs edit_theme_options.', 'wee-builder' ),
			'input_schema'        => array(
				'type'                 => 'object',
				'properties'           => array(
					'colors'  => $list,
					'fonts'   => $list,
					'sizes'   => $list,
					'customFonts' => array(
						'type'  => 'array',
						'items' => array(
							'type'                 => 'object',
							'properties'           => array(
								'name'   => array( 'type' => 'string', 'maxLength' => 50 ),
								'weight' => array( 'type' => array( 'integer', 'string' ), 'description' => '100 to 900 (default 400).' ),
								'style'  => array( 'type' => 'string', 'enum' => array( 'normal', 'italic' ) ),
								'woff2'  => array( 'type' => 'string' ),
								'woff'   => array( 'type' => 'string' ),
								'ttf'    => array( 'type' => 'string' ),
								'eot'    => array( 'type' => 'string' ),
							),
							'required'             => array( 'name' ),
							'additionalProperties' => false,
						),
					),
					'replace' => array( 'type' => 'boolean' ),
					'remove'  => array(
						'type'                 => 'object',
						'properties'           => array(
							'colors' => array( 'type' => 'array', 'items' => array( 'type' => 'string' ) ),
							'fonts'  => array( 'type' => 'array', 'items' => array( 'type' => 'string' ) ),
							'sizes'  => array( 'type' => 'array', 'items' => array( 'type' => 'string' ) ),
							'customFonts' => array( 'type' => 'array', 'items' => array( 'type' => 'string' ), 'description' => 'Font names; removes every weight and style of each.' ),
						),
						'additionalProperties' => false,
					),
					'dry_run' => array( 'type' => 'boolean' ),
				),
				'additionalProperties' => false,
			),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'update_tokens' ),
			'permission_callback' => array( self::class, 'can_manage' ),
			'meta'                => array(
				'annotations' => array(
					'readonly'    => false,
					'destructive' => true,
					'idempotent'  => true,
				),
			),
		);
		$defs['wee-builder/restore-tokens'] = array(
			'label'               => __( 'Undo the last token save', 'wee-builder' ),
			'description'         => __( 'Puts back the design tokens as they were before the last save. Needs edit_theme_options.', 'wee-builder' ),
			'input_schema'        => array( 'type' => 'object', 'additionalProperties' => false, 'default' => array() ),
			'output_schema'       => array( 'type' => 'object', 'additionalProperties' => true ),
			'execute_callback'    => array( self::class, 'restore_tokens' ),
			'permission_callback' => array( self::class, 'can_manage' ),
			'meta'                => array(
				'annotations' => array(
					'readonly'    => false,
					'destructive' => true,
					'idempotent'  => false,
				),
			),
		);

		return $defs;
	}

	/**
	 * Merge an input into the current tokens (no storing).
	 *
	 * @param array<string,mixed> $current Current tokens.
	 * @param array<string,mixed> $input   Ability input.
	 * @return array<string,mixed> Candidate tokens (not yet sanitized).
	 */
	public static function merge( array $current, array $input ): array {
		$replace = ! empty( $input['replace'] );
		$remove  = isset( $input['remove'] ) && is_array( $input['remove'] ) ? $input['remove'] : array();

		foreach ( self::LISTS as $key ) {
			$items = isset( $current[ $key ] ) && is_array( $current[ $key ] ) ? $current[ $key ] : array();

			if ( isset( $input[ $key ] ) && is_array( $input[ $key ] ) ) {
				if ( $replace ) {
					$items = array_values( $input[ $key ] );
				} else {
					foreach ( $input[ $key ] as $new ) {
						if ( ! is_array( $new ) || ! isset( $new['slug'] ) || ! is_string( $new['slug'] ) ) {
							continue;
						}
						$slug  = strtolower( $new['slug'] );
						$found = false;
						foreach ( $items as $i => $old ) {
							if ( isset( $old['slug'] ) && $old['slug'] === $slug ) {
								$items[ $i ] = array_merge( $old, $new, array( 'slug' => $slug ) );
								$found       = true;
								break;
							}
						}
						if ( ! $found ) {
							$items[] = $new;
						}
					}
				}
			}

			if ( isset( $remove[ $key ] ) && is_array( $remove[ $key ] ) ) {
				$gone  = array_map( 'strtolower', array_filter( $remove[ $key ], 'is_string' ) );
				$items = array_filter( $items, static fn( $it ) => ! is_array( $it ) || ! in_array( $it['slug'] ?? '', $gone, true ) );
			}

			$current[ $key ] = array_values( $items );
		}

		// wee-patch-437: custom fonts (@font-face files), merged by name + weight + style.
		$fonts_in = isset( $input['customFonts'] ) && is_array( $input['customFonts'] );
		$fonts_rm = isset( $remove['customFonts'] ) && is_array( $remove['customFonts'] );
		if ( $fonts_in || $fonts_rm ) {
			$faces = isset( $current['customFonts'] ) && is_array( $current['customFonts'] ) ? array_values( $current['customFonts'] ) : array();

			if ( $fonts_in ) {
				if ( $replace ) {
					$faces = array_values( $input['customFonts'] );
				} else {
					foreach ( $input['customFonts'] as $new ) {
						if ( ! is_array( $new ) ) {
							continue;
						}
						$key   = self::face_key( $new );
						$found = false;
						foreach ( $faces as $i => $old ) {
							if ( is_array( $old ) && self::face_key( $old ) === $key ) {
								$faces[ $i ] = array_merge( $old, $new );
								$found       = true;
								break;
							}
						}
						if ( ! $found ) {
							$faces[] = $new;
						}
					}
				}
			}

			if ( $fonts_rm ) {
				$gone  = array_map( 'strtolower', array_filter( $remove['customFonts'], 'is_string' ) );
				$faces = array_filter( $faces, static fn( $f ) => ! is_array( $f ) || ! in_array( strtolower( (string) ( $f['name'] ?? '' ) ), $gone, true ) );
			}

			$current['customFonts'] = array_values( $faces );
		}

		return $current;
	}

	/**
	 * Identity of one @font-face: name + weight + style.
	 *
	 * @param array<string,mixed> $face Font entry.
	 */
	private static function face_key( array $face ): string {
		$name   = isset( $face['name'] ) && is_string( $face['name'] ) ? strtolower( trim( $face['name'] ) ) : '';
		$weight = isset( $face['weight'] ) && is_scalar( $face['weight'] ) ? (string) $face['weight'] : '400';

		return $name . '|' . $weight . '|' . ( 'italic' === ( $face['style'] ?? null ) ? 'italic' : 'normal' );
	}

	/**
	 * Warnings for custom fonts or file URLs the sanitizer dropped.
	 *
	 * @param array<string,mixed> $candidate Merged, not yet sanitized.
	 * @param array<string,mixed> $clean     Sanitized.
	 * @return array<int,string>
	 */
	private static function font_warnings( array $candidate, array $clean ): array {
		$out   = array();
		$kept  = array();
		$items = isset( $clean['customFonts'] ) && is_array( $clean['customFonts'] ) ? $clean['customFonts'] : array();
		foreach ( $items as $face ) {
			$kept[ self::face_key( $face ) ] = $face;
		}

		$asked = isset( $candidate['customFonts'] ) && is_array( $candidate['customFonts'] ) ? $candidate['customFonts'] : array();
		foreach ( $asked as $face ) {
			if ( ! is_array( $face ) ) {
				continue;
			}
			$label = isset( $face['name'] ) && is_string( $face['name'] ) ? $face['name'] : '?';
			$key   = self::face_key( $face );
			if ( ! isset( $kept[ $key ] ) ) {
				/* translators: %s: font name */
				$out[] = sprintf( __( 'A custom font ("%s") was dropped: the name must be letters, digits, spaces, - or _ (starting with a letter), and it needs at least one valid file URL (woff2, woff, ttf or eot; http(s) or a path starting with /).', 'wee-builder' ), $label );
				continue;
			}
			foreach ( array_keys( GlobalStyles::FONT_FORMATS ) as $format ) {
				if ( isset( $face[ $format ] ) && '' !== trim( (string) $face[ $format ] ) && ! isset( $kept[ $key ][ $format ] ) ) {
					/* translators: 1: font name, 2: file format */
					$out[] = sprintf( __( 'Custom font "%1$s": the %2$s URL is not valid and was ignored.', 'wee-builder' ), $label, $format );
				}
			}
		}

		return $out;
	}

	/**
	 * @param mixed $input Input.
	 * @return array<string,mixed>|WP_Error
	 */
	public static function update_tokens( mixed $input = null ): array|WP_Error {
		$input = is_array( $input ) ? $input : array();
		$has   = false;
		foreach ( array_merge( self::LISTS, array( 'remove', 'customFonts' ) ) as $key ) {
			$has = $has || isset( $input[ $key ] );
		}
		if ( ! $has ) {
			return new WP_Error( 'wee_builder_tokens_empty', __( 'Pass colors, fonts, sizes, customFonts or remove.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		$current   = GlobalStyles::get();
		$candidate = self::merge( $current, $input );
		$clean     = GlobalStyles::sanitize( $candidate );

		$warnings = array();
		foreach ( self::LISTS as $key ) {
			$kept = array_column( $clean[ $key ], 'slug' );
			foreach ( $candidate[ $key ] as $item ) {
				$slug = is_array( $item ) && isset( $item['slug'] ) && is_string( $item['slug'] ) ? strtolower( $item['slug'] ) : '';
				if ( ! in_array( $slug, $kept, true ) ) {
					/* translators: 1: list name, 2: slug */
					$warnings[] = sprintf( __( 'A %1$s item ("%2$s") was dropped: invalid slug or value.', 'wee-builder' ), rtrim( $key, 's' ), $slug );
				}
			}
		}

		$warnings = array_merge( $warnings, self::font_warnings( $candidate, $clean ) );

		if ( ! empty( $input['dry_run'] ) ) {
			return array( 'dry_run' => true, 'tokens' => $clean, 'warnings' => $warnings );
		}

		return array( 'tokens' => GlobalStyles::save( $candidate ), 'warnings' => $warnings, 'can_restore' => GlobalStyles::has_previous() );
	}

	/**
	 * @return array<string,mixed>|WP_Error
	 */
	public static function restore_tokens(): array|WP_Error {
		$data = GlobalStyles::revert();

		return null === $data ? new WP_Error( 'wee_builder_no_previous', __( 'There is no earlier save to go back to.', 'wee-builder' ), array( 'status' => 409 ) ) : array( 'tokens' => $data );
	}
}
