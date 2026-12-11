<?php
/**
 * Modal element (Avada parity, patch 294): a button that opens a popup window (the browser's
 * <dialog>), closed by its close button, Escape or a click outside. Background and border
 * colours come from WeellooW Options > Builder Elements > Modal.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Support\RichText;

defined( 'ABSPATH' ) || exit;

final class Modal extends WidgetBase {

	public function type(): string {
		return 'modal';
	}

	public function label(): string {
		return __( 'Modal', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'buttonText', __( 'Button text', 'wee-builder' ), __( 'Open', 'wee-builder' ) ),
			$this->f_text( 'title', __( 'Heading', 'wee-builder' ), __( 'Modal heading', 'wee-builder' ) ),
			array(
				'key'     => 'content',
				'label'   => __( 'Content', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => __( 'Your content goes here.', 'wee-builder' ),
			),
			$this->f_select(
				'size',
				__( 'Size', 'wee-builder' ),
				array(
					'small' => __( 'Small', 'wee-builder' ),
					'large' => __( 'Large', 'wee-builder' ),
				),
				'small'
			),
			$this->f_text( 'closeText', __( 'Footer close button text (empty hides it)', 'wee-builder' ), __( 'Close', 'wee-builder' ) ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$id    = 'wee-modal-' . $this->node_id( $node );
		$title = $this->string( $node, 'title' );
		$close = $this->string( $node, 'closeText' );

		return '<div class="wee-modal-wrap">'
			. '<button type="button" class="wee-button wee-modal__open" aria-haspopup="dialog" aria-controls="' . esc_attr( $id ) . '" onclick="document.getElementById(\'' . esc_js( $id ) . '\').showModal()">' . esc_html( $this->string( $node, 'buttonText' ) ) . '</button>'
			. '<dialog class="wee-modal wee-modal--' . $this->pick( $node, 'size', array( 'small', 'large' ) ) . '" id="' . esc_attr( $id ) . '"' . ( '' !== $title ? ' aria-labelledby="' . esc_attr( $id ) . '-t"' : '' ) . ' onclick="if(event.target===this){this.close()}">'
			. '<div class="wee-modal__box"><div class="wee-modal__head">'
			. ( '' !== $title ? '<h3 class="wee-modal__title" id="' . esc_attr( $id ) . '-t">' . esc_html( $title ) . '</h3>' : '' )
			. '<form method="dialog"><button class="wee-modal__close" aria-label="' . esc_attr__( 'Close', 'wee-builder' ) . '">&times;</button></form></div>'
			. '<div class="wee-modal__body">' . RichText::kses( $this->string( $node, 'content' ) ) . '</div>'
			. ( '' !== $close ? '<form method="dialog" class="wee-modal__foot"><button class="wee-button">' . esc_html( $close ) . '</button></form>' : '' )
			. '</div></dialog></div>';
	}
}
