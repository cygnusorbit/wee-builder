<?php
/**
 * Badge element: a small label / sticker, `<span class="wee-badge wee-badge--soft">`.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Badge extends WidgetBase {

	public function type(): string {
		return 'badge';
	}

	public function label(): string {
		return __( 'Badge', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'text', __( 'Text', 'wee-builder' ), __( 'New', 'wee-builder' ) ),
			$this->f_select(
				'variant',
				__( 'Style', 'wee-builder' ),
				array(
					'solid'   => __( 'Solid', 'wee-builder' ),
					'soft'    => __( 'Soft', 'wee-builder' ),
					'outline' => __( 'Outline', 'wee-builder' ),
				),
				'soft'
			),
			array(
				'key'     => 'icon',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => '',
			),
			$this->f_toggle( 'pill', __( 'Pill shape', 'wee-builder' ), true ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$text = $this->string( $node, 'text' );

		if ( '' === $text ) {
			return '';
		}

		$class = 'wee-badge wee-badge--' . $this->pick( $node, 'variant', array( 'soft', 'solid', 'outline' ) ) . ( $this->flag( $node, 'pill' ) ? ' wee-badge--pill' : '' );

		return '<span class="' . $class . '">' . $this->icon_svg( $this->string( $node, 'icon' ) ) . esc_html( $text ) . '</span>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'variant' );
	}
}
