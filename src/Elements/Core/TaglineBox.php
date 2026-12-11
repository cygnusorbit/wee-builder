<?php
/**
 * Tagline Box element (Avada parity, patch 292): a highlighted call-to-action box with a title,
 * text and a button. Background, border colour and margins come from
 * WeellooW Options > Builder Elements > Tagline Box.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class TaglineBox extends WidgetBase {

	public function type(): string {
		return 'tagline-box';
	}

	public function label(): string {
		return __( 'Tagline Box', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'title', __( 'Title', 'wee-builder' ), __( 'Ready to get started?', 'wee-builder' ) ),
			$this->f_area( 'description', __( 'Description', 'wee-builder' ), __( 'Tell visitors what they get and why it matters.', 'wee-builder' ) ),
			$this->f_text( 'buttonText', __( 'Button text', 'wee-builder' ), __( 'Get started', 'wee-builder' ) ),
			array(
				'key'     => 'buttonLink',
				'label'   => __( 'Button link', 'wee-builder' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
			$this->f_select(
				'highlight',
				__( 'Highlight border', 'wee-builder' ),
				array(
					'none'   => __( 'None', 'wee-builder' ),
					'left'   => __( 'Left', 'wee-builder' ),
					'right'  => __( 'Right', 'wee-builder' ),
					'top'    => __( 'Top', 'wee-builder' ),
					'bottom' => __( 'Bottom', 'wee-builder' ),
				),
				'left'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$title  = $this->string( $node, 'title' );
		$desc   = $this->string( $node, 'description' );
		$button = $this->string( $node, 'buttonText' );
		$attrs  = $this->link_attrs( $this->content( $node, 'buttonLink' ) );

		if ( '' === $title && '' === $desc ) {
			return '';
		}

		return '<div class="wee-tagline wee-tagline--' . $this->pick( $node, 'highlight', array( 'left', 'none', 'right', 'top', 'bottom' ) ) . '"><div class="wee-tagline__text">'
			. ( '' !== $title ? '<h3 class="wee-tagline__title">' . esc_html( $title ) . '</h3>' : '' )
			. ( '' !== $desc ? '<p class="wee-tagline__desc">' . esc_html( $desc ) . '</p>' : '' )
			. '</div>'
			. ( '' !== $button && '' !== $attrs ? '<a class="wee-button wee-tagline__button"' . $attrs . '>' . esc_html( $button ) . '</a>' : '' )
			. '</div>';
	}
}
