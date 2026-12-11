<?php
/**
 * Shared helpers for the small content widgets (badge, progress bar,
 * countdown, ...): schema field builders and cleaned value readers.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

abstract class WidgetBase extends Element {

	public function category(): string {
		return 'widgets';
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border', 'align' );
	}

	/**
	 * @return array<string,mixed>
	 */
	protected function f_text( string $key, string $label, string $default = '' ): array {
		return array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'text',
			'default' => $default,
		);
	}

	/**
	 * @return array<string,mixed>
	 */
	protected function f_area( string $key, string $label, string $default = '' ): array {
		return array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'textarea',
			'default' => $default,
		);
	}

	/**
	 * @return array<string,mixed>
	 */
	protected function f_toggle( string $key, string $label, bool $default ): array {
		return array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'toggle',
			'default' => $default,
		);
	}

	/**
	 * @return array<string,mixed>
	 */
	protected function f_number( string $key, string $label, int $default, int $min, int $max, string $unit = '' ): array {
		$field = array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'number',
			'min'     => $min,
			'max'     => $max,
			'step'    => 1,
			'default' => $default,
		);

		if ( '' !== $unit ) {
			$field['unit'] = $unit;
		}

		return $field;
	}

	/**
	 * @param array<string,string> $options Value => label.
	 * @return array<string,mixed>
	 */
	protected function f_select( string $key, string $label, array $options, string $default ): array {
		return array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'select',
			'options' => $options,
			'default' => $default,
		);
	}

	protected function int( array $node, string $key, int $fallback, int $min, int $max ): int {
		$value = $this->content( $node, $key );

		return is_int( $value ) || is_float( $value ) ? max( $min, min( $max, (int) $value ) ) : $fallback;
	}

	protected function flag( array $node, string $key ): bool {
		return true === $this->content( $node, $key );
	}

	/**
	 * A choice that must be one of the allowed values.
	 *
	 * @param array<int,string> $allowed Allowed values (first = fallback).
	 */
	protected function pick( array $node, string $key, array $allowed ): string {
		$value = $this->string( $node, $key );

		return in_array( $value, $allowed, true ) ? $value : $allowed[0];
	}

	/**
	 * Repeater rows as plain arrays (never more than $max).
	 *
	 * @return array<int,array<string,mixed>>
	 */
	protected function rows( array $node, string $key, int $max = 20 ): array {
		$raw = $this->content( $node, $key );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $row ) {
			if ( is_array( $row ) && count( $out ) < $max ) {
				$out[] = $row;
			}
		}

		return $out;
	}

	protected function cell( array $row, string $key ): string {
		return isset( $row[ $key ] ) && is_string( $row[ $key ] ) ? $row[ $key ] : '';
	}

	protected function node_id( array $node ): string {
		return isset( $node['id'] ) && is_string( $node['id'] ) ? preg_replace( '/[^A-Za-z0-9_-]/', '', $node['id'] ) : 'x';
	}

	/**
	 * An image field as [src, alt]; src is '' when there is none.
	 *
	 * @return array{0:string,1:string}
	 */
	protected function image_of( array $node, string $key, string $size = 'large' ): array {
		$image = $this->content( $node, $key );
		$image = is_array( $image ) ? $image : array();
		$id    = isset( $image['id'] ) && is_int( $image['id'] ) && $image['id'] > 0 ? $image['id'] : 0;
		$url   = isset( $image['url'] ) && is_string( $image['url'] ) ? SafeUrl::clean( $image['url'] ) : '';
		$alt   = isset( $image['alt'] ) && is_string( $image['alt'] ) ? $image['alt'] : '';

		if ( $id > 0 ) {
			$src = wp_get_attachment_image_src( $id, $size );

			if ( is_array( $src ) && isset( $src[0] ) && is_string( $src[0] ) ) {
				$url = $src[0];
			}
		}

		return array( esc_url( $url ), $alt );
	}

	protected function icon_svg( string $slug ): string {
		return '' !== $slug && isset( Icon::ICONS[ $slug ] ) ? '<span class="wee-w-icon" aria-hidden="true">' . Icon::svg( $slug ) . '</span>' : '';
	}
}
