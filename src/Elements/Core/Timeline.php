<?php
/**
 * Timeline element: an ordered list of dated steps along a vertical line.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Timeline extends WidgetBase {

	public function type(): string {
		return 'timeline';
	}

	public function label(): string {
		return __( 'Timeline', 'wee-builder' );
	}

	public function schema(): array {
		$default = array();

		foreach ( array( '2024', '2025', '2026' ) as $i => $year ) {
			$default[] = array(
				'date'  => $year,
				'title' => 'Step ' . ( $i + 1 ),
				'text'  => __( 'Describe what happened.', 'wee-builder' ),
			);
		}

		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Steps', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => 30,
				'title_key'   => 'title',
				'item_schema' => array(
					$this->f_text( 'date', __( 'Date', 'wee-builder' ), '' ),
					$this->f_text( 'title', __( 'Title', 'wee-builder' ), __( 'Step', 'wee-builder' ) ),
					$this->f_area( 'text', __( 'Text', 'wee-builder' ), '' ),
				),
				'default'     => $default,
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$html = '';

		foreach ( $this->rows( $node, 'items', 30 ) as $row ) {
			$title = trim( $this->cell( $row, 'title' ) );

			if ( '' === $title ) {
				continue;
			}

			$date  = $this->cell( $row, 'date' );
			$text  = $this->cell( $row, 'text' );
			$html .= '<li class="wee-timeline__item"><span class="wee-timeline__dot" aria-hidden="true"></span>'
				. ( '' !== $date ? '<span class="wee-timeline__date">' . esc_html( $date ) . '</span>' : '' )
				. '<h4 class="wee-timeline__title">' . esc_html( $title ) . '</h4>'
				. ( '' !== $text ? '<p class="wee-timeline__text">' . esc_html( $text ) . '</p>' : '' ) . '</li>';
		}

		return '' === $html ? '' : '<ol class="wee-timeline">' . $html . '</ol>';
	}
}
