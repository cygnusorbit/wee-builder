<?php
/**
 * Person element (Avada parity, patch 292): picture, name, title, text and social links.
 * Picture style, background, alignment and icon position come from
 * WeellooW Options > Builder Elements > Person (and can be set per element).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Support\RichText;

defined( 'ABSPATH' ) || exit;

final class Person extends WidgetBase {

	public function type(): string {
		return 'person';
	}

	public function label(): string {
		return __( 'Person', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Person', 'wee-builder' ) => array(
					'image' => array( 1, '' ),
					'name' => array( 1, '' ),
					'title' => array( 1, '' ),
					'text' => array( 1, '' ),
				),
				__( 'Social links', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
					'newTab' => array( 1, __( 'New tab', 'wee-builder' ) ),
					'iconPosition' => array( 1, __( 'Position', 'wee-builder' ) ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'align' => array( 1, __( 'Alignment', 'wee-builder' ) ),
				),
			),
			array(),
			array(),
		);
	}

	protected function raw_schema(): array {
		$social = ( new SocialIcons() )->schema()[0];

		$social['label']   = __( 'Social links', 'wee-builder' );
		$social['default'] = array();

		return array(
			array(
				'key'     => 'image',
				'label'   => __( 'Picture', 'wee-builder' ),
				'type'    => 'image',
				'default' => array(
					'id'  => 0,
					'url' => '',
					'alt' => '',
				),
			),
			$this->f_text( 'name', __( 'Name', 'wee-builder' ), __( 'Jane Doe', 'wee-builder' ) ),
			$this->f_text( 'title', __( 'Title', 'wee-builder' ), __( 'Founder', 'wee-builder' ) ),
			array(
				'key'     => 'text',
				'label'   => __( 'Text', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => '',
			),
			$social,
			$this->f_toggle( 'newTab', __( 'Open social links in a new tab', 'wee-builder' ), true ),
			$this->f_select(
				'align',
				__( 'Content alignment', 'wee-builder' ),
				array(
					'left'   => __( 'Left', 'wee-builder' ),
					'center' => __( 'Center', 'wee-builder' ),
					'right'  => __( 'Right', 'wee-builder' ),
				),
				'left'
			),
			$this->f_select(
				'iconPosition',
				__( 'Social icon position', 'wee-builder' ),
				array(
					'top'    => __( 'Top', 'wee-builder' ),
					'bottom' => __( 'Bottom', 'wee-builder' ),
				),
				'top'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		list( $src, $alt ) = $this->image_of( $node, 'image', 'medium_large' );

		$name   = $this->string( $node, 'name' );
		$title  = $this->string( $node, 'title' );
		$text   = RichText::kses( $this->string( $node, 'text' ) );
		$icons  = ( new SocialIcons() )->render(
			array(
				'type'    => 'social-icons',
				'content' => array(
					'items'  => $this->rows( $node, 'items' ),
					'newTab' => $this->flag( $node, 'newTab' ),
				),
			),
			''
		);
		$bottom = 'bottom' === $this->pick( $node, 'iconPosition', array( 'top', 'bottom' ) );

		return '<div class="wee-person wee-person--' . $this->pick( $node, 'align', array( 'left', 'center', 'right' ) ) . '">'
			. ( '' !== $src ? '<img class="wee-person__img" src="' . $src . '" alt="' . esc_attr( '' !== $alt ? $alt : $name ) . '" loading="lazy" decoding="async">' : '' )
			. '<div class="wee-person__body">'
			. ( '' !== $name ? '<h4 class="wee-person__name">' . esc_html( $name ) . '</h4>' : '' )
			. ( '' !== $title ? '<p class="wee-person__title">' . esc_html( $title ) . '</p>' : '' )
			. ( $bottom ? '' : $icons )
			. ( '' !== trim( $text ) ? '<div class="wee-person__text">' . $text . '</div>' : '' )
			. ( $bottom ? $icons : '' )
			. '</div></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'align' );
	}
}
