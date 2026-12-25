<?php
/**
 * Checklist element (Avada Checklist): a list with an icon before each item, optionally in a circle,
 * optionally with dividers between the items. Colours and typography come from the Style panel.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Checklist extends WidgetBase {

	public function type(): string {
		return 'checklist';
	}

	public function label(): string {
		return __( 'Checklist', 'wee-builder' );
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border', 'align' );
	}

	public function schema(): array {
		$default = array();

		foreach ( array( 'Unlimited projects', 'Priority support', 'Free updates' ) as $text ) {
			$default[] = array(
				'icon' => 'check',
				'text' => $text,
			);
		}

		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Items', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => 30,
				'title_key'   => 'text',
				'item_schema' => array(
					array(
						'key'     => 'icon',
						'label'   => __( 'Icon', 'wee-builder' ),
						'type'    => 'icon',
						'default' => 'check',
					),
					$this->f_text( 'text', __( 'Text', 'wee-builder' ), __( 'List item', 'wee-builder' ) ),
				),
				'default'     => $default,
			),
			array(
				'key'     => 'iconColor',
				'label'   => __( 'Icon colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			$this->f_toggle( 'circle', __( 'Icons in a circle', 'wee-builder' ), true ),
			$this->f_number( 'iconSize', __( 'Icon size', 'wee-builder' ), 16, 8, 64, 'px' ),
			$this->f_toggle( 'dividers', __( 'Dividers between items', 'wee-builder' ), false ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$html = '';

		foreach ( $this->rows( $node, 'items', 30 ) as $row ) {
			$text = trim( $this->cell( $row, 'text' ) );

			if ( '' === $text ) {
				continue;
			}

			$icon  = $this->icon_svg( $this->cell( $row, 'icon' ) );
			$html .= '<li class="wee-checklist__item">' . ( '' !== $icon ? '<span class="wee-checklist__icon">' . $icon . '</span>' : '' ) . '<span class="wee-checklist__text">' . esc_html( $text ) . '</span></li>';
		}

		if ( '' === $html ) {
			return '';
		}

		$size  = $this->int( $node, 'iconSize', 16, 8, 64 );
		$class = 'wee-checklist' . ( $this->flag( $node, 'circle' ) ? ' wee-checklist--circle' : '' ) . ( $this->flag( $node, 'dividers' ) ? ' wee-checklist--divided' : '' );

		$color = trim( (string) ( $node['content']['iconColor'] ?? '' ) ); // wee-patch-1274.
		$tint  = 1 === preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\))$/', $color ) ? ';--wee-accent:' . $color : '';

		return '<ul class="' . esc_attr( $class ) . '" style="' . esc_attr( '--wee-checklist-size:' . $size . 'px' . $tint ) . '">' . $html . '</ul>';
	}
}
