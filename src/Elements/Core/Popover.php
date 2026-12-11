<?php
/**
 * Popover element (Avada parity, patch 292): a word or phrase that shows a small box with a
 * title and text on hover, keyboard focus or tap. Colours and the default position come from
 * WeellooW Options > Builder Elements > Popover.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Popover extends WidgetBase {

	public function type(): string {
		return 'popover';
	}

	public function label(): string {
		return __( 'Popover', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'trigger', __( 'Triggering text', 'wee-builder' ), __( 'Hover me', 'wee-builder' ) ),
			$this->f_text( 'title', __( 'Popover heading', 'wee-builder' ), __( 'Popover title', 'wee-builder' ) ),
			$this->f_area( 'content', __( 'Popover text', 'wee-builder' ), __( 'Some helpful text.', 'wee-builder' ) ),
			$this->f_select(
				'placement',
				__( 'Popover position', 'wee-builder' ),
				array(
					'top'    => __( 'Top', 'wee-builder' ),
					'right'  => __( 'Right', 'wee-builder' ),
					'bottom' => __( 'Bottom', 'wee-builder' ),
					'left'   => __( 'Left', 'wee-builder' ),
				),
				'top'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$trigger = $this->string( $node, 'trigger' );

		if ( '' === $trigger ) {
			return '';
		}

		$id      = 'wee-pop-' . $this->node_id( $node );
		$title   = $this->string( $node, 'title' );
		$content = $this->string( $node, 'content' );

		return '<span class="wee-popover wee-popover--' . $this->pick( $node, 'placement', array( 'top', 'right', 'bottom', 'left' ) ) . '">'
			. '<span class="wee-popover__trigger" tabindex="0" aria-describedby="' . esc_attr( $id ) . '">' . esc_html( $trigger ) . '</span>'
			. '<span class="wee-popover__box" role="tooltip" id="' . esc_attr( $id ) . '">'
			. ( '' !== $title ? '<span class="wee-popover__title">' . esc_html( $title ) . '</span>' : '' )
			. ( '' !== $content ? '<span class="wee-popover__content">' . nl2br( esc_html( $content ) ) . '</span>' : '' )
			. '</span></span>';
	}
}
