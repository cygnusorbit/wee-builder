<?php
/**
 * Icon Box element: an icon from the icon set with a title, a description
 * and an optional link.
 *
 *     <div class="wee-icon-box">
 *       <span class="wee-icon-box__icon" style="font-size:40px"><svg ...></svg></span>
 *       <div class="wee-icon-box__body">...</div>
 *     </div>
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class IconBox extends Box {

	public function type(): string {
		return 'icon-box';
	}

	public function label(): string {
		return __( 'Icon Box', 'wee-builder' );
	}

	protected function default_title(): string {
		return __( 'Icon box title', 'wee-builder' );
	}

	public function schema(): array {
		return array_merge(
			array(
				array(
					'key'     => 'icon',
					'label'   => __( 'Icon', 'wee-builder' ),
					'type'    => 'icon',
					'default' => 'star',
				),
				array(
					'key'     => 'iconSize',
					'label'   => __( 'Icon size', 'wee-builder' ),
					'type'    => 'number',
					'min'     => 8,
					'max'     => 256,
					'step'    => 1,
					'unit'    => 'px',
					'default' => 40,
				),
			),
			$this->text_fields()
		);
	}

	public function render( array $node, string $children_html ): string {
		$svg  = Icon::svg( $this->string( $node, 'icon' ) );
		$size = $this->content( $node, 'iconSize' );
		$size = is_int( $size ) && $size >= 8 && $size <= 256 ? $size : 40;
		$icon = '' === $svg ? '' : '<span class="wee-icon-box__icon" style="font-size:' . $size . 'px">' . $this->linked_media( $node, $svg ) . '</span>';
		$body = $this->body( $node, 'wee-icon-box' );

		if ( '' === $icon && '' === $body ) {
			return '';
		}

		return '<div class="wee-icon-box">' . $icon . $body . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'iconSize' );
	}
}
