<?php
/**
 * Per-document settings an add-on shows in the editor's Settings tab when no
 * element is selected (the Pro theme builder shows its display conditions
 * here). Core only carries the contract:
 *
 *     add_filter( 'wee_builder_document_settings', function ( $settings, $post ) {
 *         $settings['title']  = 'Display';
 *         $settings['fields'] = [ [ 'key' => 'priority', 'label' => 'Priority', 'type' => 'number' ] ];
 *         $settings['values'] = [ 'priority' => 10 ];
 *         return $settings;
 *     }, 10, 2 );
 *     add_action( 'wee_builder_save_document_settings', function ( $post_id, $values ) { ... }, 10, 2 );
 *
 * Field types: text, number, select (`options` = value => label), toggle and
 * widget (`widget` = key of a script-registered control,
 * `window.weeBuilder.fieldWidgets[ key ]( element, { field, value, onChange } )`).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WP_Post;

defined( 'ABSPATH' ) || exit;

final class DocumentSettings {

	/**
	 * Field types the editor can show.
	 *
	 * @var string[]
	 */
	public const TYPES = array( 'text', 'number', 'select', 'toggle', 'widget' );

	/**
	 * Cleaned settings for a post: `{ title, fields, values }`, or an empty
	 * array when no add-on offers any.
	 *
	 * @param WP_Post $post The post.
	 * @return array<string,mixed>
	 */
	public static function for_post( WP_Post $post ): array {
		/**
		 * Filters the settings of a document.
		 *
		 * @param array   $settings `{ title, fields, values }`.
		 * @param WP_Post $post     The post.
		 */
		$raw = apply_filters( 'wee_builder_document_settings', array(), $post );

		if ( ! is_array( $raw ) || empty( $raw['fields'] ) || ! is_array( $raw['fields'] ) ) {
			return array();
		}

		$fields = array();

		foreach ( $raw['fields'] as $field ) {
			$clean = self::field( $field );

			if ( null !== $clean ) {
				$fields[] = $clean;
			}
		}

		if ( array() === $fields ) {
			return array();
		}

		return array(
			'title'  => isset( $raw['title'] ) && is_string( $raw['title'] ) ? $raw['title'] : '',
			'fields' => $fields,
			'values' => isset( $raw['values'] ) && is_array( $raw['values'] ) ? (object) $raw['values'] : (object) array(),
		);
	}

	/**
	 * Save values and return the refreshed settings.
	 *
	 * @param WP_Post             $post   The post.
	 * @param array<string,mixed> $values Submitted values.
	 * @return array<string,mixed>
	 */
	public static function save( WP_Post $post, array $values ): array {
		/**
		 * Fires when the editor saves a document's settings. The add-on
		 * validates and stores the values.
		 *
		 * @param int                 $post_id Post id.
		 * @param array<string,mixed> $values  Submitted values.
		 */
		do_action( 'wee_builder_save_document_settings', $post->ID, $values );

		return self::for_post( get_post( $post->ID ) ?? $post );
	}

	/**
	 * One cleaned field, or null.
	 *
	 * @param mixed $field Raw field.
	 * @return array<string,mixed>|null
	 */
	private static function field( mixed $field ): ?array {
		if ( ! is_array( $field ) || ! isset( $field['key'], $field['type'] ) || ! is_string( $field['key'] ) || ! in_array( $field['type'], self::TYPES, true ) ) {
			return null;
		}

		if ( 1 !== preg_match( '/\A[A-Za-z][A-Za-z0-9_]{0,40}\z/', $field['key'] ) ) {
			return null;
		}

		$out = array(
			'key'   => $field['key'],
			'type'  => $field['type'],
			'label' => isset( $field['label'] ) && is_string( $field['label'] ) ? $field['label'] : '',
			'help'  => isset( $field['help'] ) && is_string( $field['help'] ) ? $field['help'] : '',
		);

		if ( 'select' === $field['type'] ) {
			$options = array();

			foreach ( isset( $field['options'] ) && is_array( $field['options'] ) ? $field['options'] : array() as $value => $label ) {
				if ( is_string( $label ) ) {
					$options[] = array(
						'value' => (string) $value,
						'label' => $label,
					);
				}
			}

			$out['options'] = $options;
		}

		if ( 'number' === $field['type'] ) {
			foreach ( array( 'min', 'max', 'step' ) as $bound ) {
				if ( isset( $field[ $bound ] ) && is_numeric( $field[ $bound ] ) ) {
					$out[ $bound ] = $field[ $bound ] + 0;
				}
			}
		}

		if ( 'widget' === $field['type'] ) {
			if ( ! isset( $field['widget'] ) || ! is_string( $field['widget'] ) || 1 !== preg_match( '/\A[a-z0-9_-]{1,40}\z/', $field['widget'] ) ) {
				return null;
			}

			$out['widget'] = $field['widget'];
			$out['config'] = isset( $field['config'] ) && is_array( $field['config'] ) ? $field['config'] : array();
		}

		return $out;
	}
}
