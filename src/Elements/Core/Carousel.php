<?php
/**
 * Carousel element (Avada parity, patch 296): a row of pictures that scrolls with arrows,
 * swipe or keyboard and can play by itself. Navigation colours and autoplay speed come from
 * WeellooW Options > Builder Elements > Carousel.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class Carousel extends WidgetBase {

	public function type(): string {
		return 'carousel';
	}

	public function label(): string {
		return __( 'Carousel', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Slides', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
				),
				__( 'Playback', 'wee-builder' ) => array(
					'columns' => array( 2, __( 'Visible', 'wee-builder' ) ),
					'speed' => array( 2, __( 'Speed', 'wee-builder' ) ),
					'autoplay' => array( 1, '' ),
					'showTitle' => array( 2, __( 'Titles', 'wee-builder' ) ),
					'arrows' => array( 2, __( 'Arrows', 'wee-builder' ) ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'gap' => array( 1, __( 'Space', 'wee-builder' ) ),
				),
			),
			array(),
			array(),
		);
	}

	protected function raw_schema(): array {
		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Slides', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => 60,
				'title_key'   => 'title',
				'item_schema' => array(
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
					array(
						'key'     => 'title',
						'label'   => __( 'Title', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
					array(
						'key'     => 'link',
						'label'   => __( 'Link', 'wee-builder' ),
						'type'    => 'url',
						'default' => '',
					),
				),
				'default'     => array(),
			),
			$this->f_number( 'columns', __( 'Visible slides', 'wee-builder' ), 4, 1, 6 ),
			$this->f_number( 'gap', __( 'Space between', 'wee-builder' ), 20, 0, 100, 'px' ),
			$this->f_toggle( 'showTitle', __( 'Show titles', 'wee-builder' ), false ),
			$this->f_toggle( 'arrows', __( 'Show arrows', 'wee-builder' ), true ),
			$this->f_toggle( 'autoplay', __( 'Autoplay', 'wee-builder' ), false ),
			$this->f_number( 'speed', __( 'Autoplay speed', 'wee-builder' ), 2500, 500, 20000, 'ms' ),
		);
	}

	public function scripts(): array {
		return array( Assets::CAROUSEL );
	}

	public function render( array $node, string $children_html ): string {
		$html  = '';
		$title = $this->flag( $node, 'showTitle' );

		foreach ( $this->rows( $node, 'items', 60 ) as $row ) {
			list( $src, $alt ) = $this->image_of( array( 'content' => array( 'i' => $row['image'] ?? array() ) ), 'i', 'medium_large' );

			if ( '' === $src ) {
				continue;
			}

			$name = $this->cell( $row, 'title' );
			$href = esc_url( $this->cell( $row, 'link' ) );
			$img  = '<img class="wee-carousel__img" src="' . $src . '" alt="' . esc_attr( '' !== $alt ? $alt : $name ) . '" loading="lazy" decoding="async">';
			$html .= '<figure class="wee-carousel__item">' . ( '' !== $href ? '<a href="' . $href . '">' . $img . '</a>' : $img )
				. ( $title && '' !== $name ? '<figcaption class="wee-carousel__title">' . esc_html( $name ) . '</figcaption>' : '' ) . '</figure>';
		}

		if ( '' === $html ) {
			return '';
		}

		$arrows = $this->flag( $node, 'arrows' )
			? '<button type="button" class="wee-carousel__nav wee-carousel__nav--prev" aria-label="' . esc_attr__( 'Previous', 'wee-builder' ) . '">&#8249;</button><button type="button" class="wee-carousel__nav wee-carousel__nav--next" aria-label="' . esc_attr__( 'Next', 'wee-builder' ) . '">&#8250;</button>'
			: '';

		return '<div class="wee-carousel" data-wee-carousel' . ( $this->flag( $node, 'autoplay' ) ? ' data-autoplay="' . $this->int( $node, 'speed', 2500, 500, 20000 ) . '"' : '' ) . ' style="--wee-car-cols:' . $this->int( $node, 'columns', 4, 1, 6 ) . ';--wee-car-gap:' . $this->int( $node, 'gap', 20, 0, 100 ) . 'px">'
			. '<div class="wee-carousel__track" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' . esc_attr__( 'Carousel', 'wee-builder' ) . '">' . $html . '</div>' . $arrows . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'gap' );
	}
}
