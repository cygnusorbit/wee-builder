<?php
/**
 * Flip Box element (Avada parity, patch 294): a card that turns over on hover, keyboard focus
 * or tap to show its back. Effect, direction, speed, colours, border and corners come from
 * WeellooW Options > Builder Elements > Flip Boxes (direction and effect can be set per element).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class FlipBox extends WidgetBase {

	public function type(): string {
		return 'flip-box';
	}

	public function label(): string {
		return __( 'Flip Box', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Front', 'wee-builder' ) => array(
					'icon' => array( 1, '' ),
					'frontTitle' => array( 1, __( 'Heading', 'wee-builder' ) ),
					'frontText' => array( 1, __( 'Text', 'wee-builder' ) ),
				),
				__( 'Back', 'wee-builder' ) => array(
					'backTitle' => array( 1, __( 'Heading', 'wee-builder' ) ),
					'backText' => array( 1, __( 'Text', 'wee-builder' ) ),
					'buttonText' => array( 1, '' ),
					'buttonLink' => array( 1, __( 'Button link', 'wee-builder' ) ),
				),
				__( 'Flip', 'wee-builder' ) => array(
					'direction' => array( 1, __( 'Direction', 'wee-builder' ) ),
				),
				__( 'Design', 'wee-builder' ) => array(
					'effect' => array( 1, __( 'Effect', 'wee-builder' ) ),
					'minHeight' => array( 1, __( 'Min height', 'wee-builder' ) ),
				),
			),
			array(),
			array(),
		);
	}

	protected function raw_schema(): array {
		return array(
			array(
				'key'     => 'icon',
				'label'   => __( 'Front icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => 'star',
			),
			$this->f_text( 'frontTitle', __( 'Front heading', 'wee-builder' ), __( 'Front side', 'wee-builder' ) ),
			$this->f_area( 'frontText', __( 'Front text', 'wee-builder' ), __( 'Hover to see the back.', 'wee-builder' ) ),
			$this->f_text( 'backTitle', __( 'Back heading', 'wee-builder' ), __( 'Back side', 'wee-builder' ) ),
			$this->f_area( 'backText', __( 'Back text', 'wee-builder' ), __( 'More details go here.', 'wee-builder' ) ),
			$this->f_text( 'buttonText', __( 'Back button text', 'wee-builder' ), '' ),
			array(
				'key'     => 'buttonLink',
				'label'   => __( 'Back button link', 'wee-builder' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
			$this->f_select(
				'direction',
				__( 'Flip direction', 'wee-builder' ),
				array(
					'right' => __( 'Flip Right', 'wee-builder' ),
					'left'  => __( 'Flip Left', 'wee-builder' ),
					'up'    => __( 'Flip Up', 'wee-builder' ),
					'down'  => __( 'Flip Down', 'wee-builder' ),
				),
				'right'
			),
			$this->f_select(
				'effect',
				__( 'Flip effect', 'wee-builder' ),
				array(
					'classic' => __( 'Classic', 'wee-builder' ),
					'3d'      => __( '3d', 'wee-builder' ),
				),
				'classic'
			),
			$this->f_number( 'minHeight', __( 'Minimum height', 'wee-builder' ), 260, 80, 1000, 'px' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$attrs  = $this->link_attrs( $this->content( $node, 'buttonLink' ) );
		$button = $this->string( $node, 'buttonText' );
		$side   = static function ( string $class, string $title, string $text, string $before, string $after ): string {
			return '<div class="wee-flip-box__side wee-flip-box__' . $class . '"><div class="wee-flip-box__inner">' . $before
				. ( '' !== $title ? '<h3 class="wee-flip-box__heading">' . esc_html( $title ) . '</h3>' : '' )
				. ( '' !== $text ? '<p class="wee-flip-box__text">' . nl2br( esc_html( $text ) ) . '</p>' : '' ) . $after . '</div></div>';
		};

		return '<div class="wee-flip-box wee-flip-box--' . $this->pick( $node, 'direction', array( 'right', 'left', 'up', 'down' ) ) . ' wee-flip-box--' . $this->pick( $node, 'effect', array( 'classic', '3d' ) ) . '" tabindex="0" style="min-height:' . $this->int( $node, 'minHeight', 260, 80, 1000 ) . 'px">'
			. $side( 'front', $this->string( $node, 'frontTitle' ), $this->string( $node, 'frontText' ), $this->icon_svg( $this->string( $node, 'icon' ) ), '' )
			. $side( 'back', $this->string( $node, 'backTitle' ), $this->string( $node, 'backText' ), '', '' === $button || '' === $attrs ? '' : '<a class="wee-button wee-flip-box__button"' . $attrs . '>' . esc_html( $button ) . '</a>' )
			. '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'effect', 'minHeight' );
	}
}
