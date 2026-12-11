<?php
/**
 * Testimonial element: quote, author, role, avatar and a star rating.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Testimonial extends WidgetBase {

	public function type(): string {
		return 'testimonial';
	}

	public function label(): string {
		return __( 'Testimonial', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_area( 'quote', __( 'Quote', 'wee-builder' ), __( 'This tool saved us weeks of work.', 'wee-builder' ) ),
			$this->f_text( 'name', __( 'Name', 'wee-builder' ), __( 'Alex Morgan', 'wee-builder' ) ),
			$this->f_text( 'role', __( 'Role / company', 'wee-builder' ), __( 'Designer, Studio Nine', 'wee-builder' ) ),
			array(
				'key'     => 'avatar',
				'label'   => __( 'Photo', 'wee-builder' ),
				'type'    => 'image',
				'default' => array(
					'id'  => 0,
					'url' => '',
					'alt' => '',
				),
			),
			$this->f_number( 'rating', __( 'Stars (0 = none)', 'wee-builder' ), 5, 0, 5 ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$quote = $this->string( $node, 'quote' );

		if ( '' === $quote ) {
			return '';
		}

		$rating = $this->int( $node, 'rating', 5, 0, 5 );
		$stars  = '';

		if ( $rating > 0 ) {
			/* translators: %d: number of stars out of five */
			$stars = '<div class="wee-testimonial__stars" role="img" aria-label="' . esc_attr( sprintf( __( '%d out of 5 stars', 'wee-builder' ), $rating ) ) . '">' . str_repeat( '<span class="wee-star is-on">&#9733;</span>', $rating ) . str_repeat( '<span class="wee-star">&#9733;</span>', 5 - $rating ) . '</div>';
		}

		list( $src, $alt ) = $this->image_of( $node, 'avatar', 'thumbnail' );
		$name              = $this->string( $node, 'name' );
		$role              = $this->string( $node, 'role' );
		$who               = ( '' !== $src ? '<img class="wee-testimonial__avatar" src="' . $src . '" alt="' . esc_attr( $alt ) . '" width="48" height="48" loading="lazy" decoding="async">' : '' )
			. '<span class="wee-testimonial__who">' . ( '' !== $name ? '<span class="wee-testimonial__name">' . esc_html( $name ) . '</span>' : '' ) . ( '' !== $role ? '<span class="wee-testimonial__role">' . esc_html( $role ) . '</span>' : '' ) . '</span>';

		return '<figure class="wee-testimonial">' . $stars . '<blockquote class="wee-testimonial__quote">' . esc_html( $quote ) . '</blockquote>'
			. ( '' !== $name . $role . $src ? '<figcaption class="wee-testimonial__by">' . $who . '</figcaption>' : '' ) . '</figure>';
	}
}
