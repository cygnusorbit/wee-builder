<?php
/**
 * Rotating Text element (wee-patch-455): a headline whose key word changes every few seconds ("Build faster / better / together"). Screen readers get the first word; reduced-motion visitors see it without movement.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class RotatingText extends WidgetBase {

	public function type(): string {
		return 'rotating-text';
	}

	public function label(): string {
		return __( 'Rotating Text', 'wee-builder' );
	}

	public function category(): string {
		return 'widgets';
	}

	public function icon(): string {
		return 'heading';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array( Assets::SITE_UI );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'before', __( 'Text before', 'wee-builder' ), 'Build' ),
			$this->f_area( 'words', __( 'Rotating words (one per line)', 'wee-builder' ), 'faster
better
together' ),
			$this->f_text( 'after', __( 'Text after', 'wee-builder' ), 'with WeellooW' ),
			$this->f_select( 'tag', __( 'HTML tag', 'wee-builder' ), array( 'h2' => __( 'H2', 'wee-builder' ), 'h1' => __( 'H1', 'wee-builder' ), 'h3' => __( 'H3', 'wee-builder' ), 'h4' => __( 'H4', 'wee-builder' ), 'h5' => __( 'H5', 'wee-builder' ), 'h6' => __( 'H6', 'wee-builder' ), 'p' => __( 'Paragraph', 'wee-builder' ), 'div' => __( 'Div', 'wee-builder' ) ), 'h2' ),
			$this->f_select( 'effect', __( 'Effect', 'wee-builder' ), array( 'fade' => __( 'Fade', 'wee-builder' ), 'slide' => __( 'Slide up', 'wee-builder' ) ), 'fade' ),
			$this->f_number( 'interval', __( 'Seconds per word', 'wee-builder' ), 3, 1, 12, 's' ),
			array( 'key' => 'wordColor', 'label' => __( 'Rotating word colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$tag      = $this->pick( $node, 'tag', array( 'h2', 'h1', 'h3', 'h4', 'h5', 'h6', 'p', 'div' ) );
		$effect   = $this->pick( $node, 'effect', array( 'fade', 'slide' ) );
		$interval = $this->int( $node, 'interval', 3, 1, 12 ) * 1000;
		$before   = $this->string( $node, 'before' );
		$after    = $this->string( $node, 'after' );
		$lines    = preg_split( '/\r\n|\r|\n/', $this->string( $node, 'words' ) );
		$words    = array();

		foreach ( is_array( $lines ) ? $lines : array() as $line ) {
			$line = trim( (string) $line );

			if ( '' !== $line && count( $words ) < 12 ) {
				$words[] = $line;
			}
		}

		if ( array() === $words ) {
			return '';
		}

		$spans = '';

		foreach ( $words as $i => $word ) {
			$spans .= '<span class="wee-rot__word' . ( 0 === $i ? ' is-active' : '' ) . '">' . esc_html( $word ) . '</span>';
		}

		$color = sanitize_hex_color( $this->string( $node, 'wordColor' ) );
		$style = is_string( $color ) && '' !== $color ? ' style="--wee-rot-color:' . esc_attr( $color ) . '"' : '';

		return '<' . $tag . ' class="wee-rot wee-rot--' . esc_attr( $effect ) . '" data-wee-rot data-interval="' . $interval . '"' . $style . '>'
			. ( '' !== $before ? '<span class="wee-rot__before">' . esc_html( $before ) . ' </span>' : '' )
			. '<span class="wee-rot__words" aria-hidden="true">' . $spans . '</span>'
			. '<span class="screen-reader-text">' . esc_html( $words[0] ) . '</span>'
			. ( '' !== $after ? '<span class="wee-rot__after"> ' . esc_html( $after ) . '</span>' : '' )
			. '</' . $tag . '>';
	}
}
