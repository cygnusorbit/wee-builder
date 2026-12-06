<?php
/**
 * Image Box element: an image with a title, a description and an optional
 * link, the image on top, left or right.
 *
 *     <div class="wee-image-box wee-image-box--top">
 *       <figure class="wee-image-box__media"><img ...></figure>
 *       <div class="wee-image-box__body"><h3 class="wee-image-box__title">..</h3>
 *         <p class="wee-image-box__text">..</p></div>
 *     </div>
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class ImageBox extends Box {

	/**
	 * Image positions.
	 *
	 * @var string[]
	 */
	public const POSITIONS = array( 'top', 'left', 'right' );

	public function type(): string {
		return 'image-box';
	}

	public function label(): string {
		return __( 'Image Box', 'wee-builder' );
	}

	public function category(): string {
		return 'media';
	}

	protected function default_title(): string {
		return __( 'Image box title', 'wee-builder' );
	}

	public function schema(): array {
		return array_merge(
			array(
				array(
					'key'     => 'image',
					'label'   => __( 'Image', 'wee-builder' ),
					'type'    => 'image',
					'default' => array(
						'id'  => 0,
						'url' => '',
						'alt' => '',
					),
				),
				array(
					'key'     => 'position',
					'label'   => __( 'Image position', 'wee-builder' ),
					'type'    => 'select',
					'options' => array(
						'top'   => __( 'Top', 'wee-builder' ),
						'left'  => __( 'Left', 'wee-builder' ),
						'right' => __( 'Right', 'wee-builder' ),
					),
					'default' => 'top',
				),
			),
			$this->text_fields()
		);
	}

	public function render( array $node, string $children_html ): string {
		$position = $this->string( $node, 'position' );
		$position = in_array( $position, self::POSITIONS, true ) ? $position : 'top';
		$img      = Markup::image( $this->content( $node, 'image' ), 'medium_large', 'wee-image-box__img' );
		$media    = '' === $img ? '' : '<figure class="wee-image-box__media">' . $this->linked_media( $node, $img ) . '</figure>';
		$body     = $this->body( $node, 'wee-image-box' );

		if ( '' === $media && '' === $body ) {
			return '';
		}

		return '<div class="wee-image-box wee-image-box--' . $position . '">' . $media . $body . '</div>';
	}
}
