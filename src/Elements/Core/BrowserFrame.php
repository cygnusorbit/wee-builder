<?php
/**
 * Browser frame element: an image inside a window with traffic-light dots and
 * an address bar, for product screenshots.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class BrowserFrame extends WidgetBase {

	public function type(): string {
		return 'browser-frame';
	}

	public function label(): string {
		return __( 'Browser frame', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'image',
				'label'   => __( 'Screenshot', 'wee-builder' ),
				'type'    => 'image',
				'default' => array(
					'id'  => 0,
					'url' => '',
					'alt' => '',
				),
			),
			$this->f_text( 'address', __( 'Address bar text', 'wee-builder' ), 'example.com' ),
			$this->f_select(
				'theme',
				__( 'Theme', 'wee-builder' ),
				array(
					'light' => __( 'Light', 'wee-builder' ),
					'dark'  => __( 'Dark', 'wee-builder' ),
				),
				'light'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		list( $src, $alt ) = $this->image_of( $node, 'image' );

		return '<div class="wee-frame wee-frame--' . $this->pick( $node, 'theme', array( 'light', 'dark' ) ) . '">'
			. '<div class="wee-frame__bar" aria-hidden="true"><span class="wee-frame__dots"><i></i><i></i><i></i></span><span class="wee-frame__url">' . esc_html( $this->string( $node, 'address' ) ) . '</span></div>'
			. '<div class="wee-frame__body">' . ( '' !== $src ? '<img src="' . $src . '" alt="' . esc_attr( $alt ) . '" loading="lazy" decoding="async">' : '<div class="wee-frame__empty"></div>' ) . '</div></div>';
	}
}
