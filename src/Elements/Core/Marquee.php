<?php
/**
 * Marquee element: a looping ticker of text items. Pure CSS animation; the
 * list is repeated once (aria-hidden) so the loop is seamless. Pauses on hover
 * and under prefers-reduced-motion it stops.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Marquee extends WidgetBase {

	public function type(): string {
		return 'marquee';
	}

	public function label(): string {
		return __( 'Marquee', 'wee-builder' );
	}

	public function schema(): array {
		$default = array();

		foreach ( array( 'Design', 'Build', 'Launch', 'Grow' ) as $text ) {
			$default[] = array( 'text' => $text );
		}

		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Items', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => 30,
				'title_key'   => 'text',
				'item_schema' => array( $this->f_text( 'text', __( 'Text', 'wee-builder' ), __( 'Item', 'wee-builder' ) ) ),
				'default'     => $default,
			),
			$this->f_number( 'speed', __( 'Seconds per loop', 'wee-builder' ), 20, 4, 120, 's' ),
			$this->f_select(
				'direction',
				__( 'Direction', 'wee-builder' ),
				array(
					'left'  => __( 'Left', 'wee-builder' ),
					'right' => __( 'Right', 'wee-builder' ),
				),
				'left'
			),
			$this->f_toggle( 'pause', __( 'Pause on hover', 'wee-builder' ), true ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$items = '';

		foreach ( $this->rows( $node, 'items', 30 ) as $row ) {
			$text = trim( $this->cell( $row, 'text' ) );

			if ( '' !== $text ) {
				$items .= '<li class="wee-marquee__item">' . esc_html( $text ) . '</li>';
			}
		}

		if ( '' === $items ) {
			return '';
		}

		$class = 'wee-marquee' . ( 'right' === $this->pick( $node, 'direction', array( 'left', 'right' ) ) ? ' wee-marquee--right' : '' ) . ( $this->flag( $node, 'pause' ) ? ' wee-marquee--pause' : '' );

		return '<div class="' . $class . '" style="--wee-marquee-speed:' . $this->int( $node, 'speed', 20, 4, 120 ) . 's"><div class="wee-marquee__track">'
			. '<ul class="wee-marquee__list">' . $items . '</ul><ul class="wee-marquee__list" aria-hidden="true">' . $items . '</ul></div></div>';
	}
}
