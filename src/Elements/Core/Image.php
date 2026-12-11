<?php
/**
 * Image element: `<img class="wee-image" src alt loading="lazy" decoding="async">`.
 *
 * With a media library id the URL (and width/height) come from the attachment
 * at the chosen size; otherwise the stored URL is used. No URL renders nothing.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class Image extends Element {

	/**
	 * Image sizes offered.
	 *
	 * @var string[]
	 */
	public const SIZES = array( 'thumbnail', 'medium', 'large', 'full' );

	public function type(): string {
		return 'image';
	}

	public function label(): string {
		return __( 'Image', 'wee-builder' );
	}

	public function category(): string {
		return 'media';
	}

	public function schema(): array {
		return array(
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
				'key'     => 'size',
				'label'   => __( 'Image size', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'thumbnail' => __( 'Thumbnail', 'wee-builder' ),
					'medium'    => __( 'Medium', 'wee-builder' ),
					'large'     => __( 'Large', 'wee-builder' ),
					'full'      => __( 'Full size', 'wee-builder' ),
				),
				'default' => 'large',
			),
			array(
				'key'     => 'link',
				'label'   => __( 'Link', 'wee-builder' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'size', 'border', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		$image = $this->content( $node, 'image' );
		$image = is_array( $image ) ? $image : array();
		$id    = isset( $image['id'] ) && is_int( $image['id'] ) && $image['id'] > 0 ? $image['id'] : 0;
		$url   = isset( $image['url'] ) && is_string( $image['url'] ) ? SafeUrl::clean( $image['url'] ) : '';
		$alt   = isset( $image['alt'] ) && is_string( $image['alt'] ) ? $image['alt'] : '';
		$size  = $this->string( $node, 'size' );
		$size  = in_array( $size, self::SIZES, true ) ? $size : 'large';
		$dims  = '';

		if ( $id > 0 ) {
			$src = wp_get_attachment_image_src( $id, $size );

			if ( is_array( $src ) && isset( $src[0] ) && is_string( $src[0] ) && '' !== $src[0] ) {
				$url = $src[0];

				if ( ! empty( $src[1] ) && ! empty( $src[2] ) ) {
					$dims = ' width="' . (int) $src[1] . '" height="' . (int) $src[2] . '"';
				}
			}
		}

		$src = SafeUrl::esc( $url );

		if ( '' === $src ) {
			return '';
		}

		/* wee-patch-149 */
		$img   = '<img class="wee-image" src="' . $src . '" alt="' . esc_attr( $alt ) . '"' . $dims . ' loading="lazy" decoding="async">';
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );

		return '' !== $attrs ? '<a' . $attrs . '>' . $img . '</a>' : $img;
	}
}
