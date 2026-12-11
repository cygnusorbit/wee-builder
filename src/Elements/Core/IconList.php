<?php
/**
 * Icon list element: `<ul class="wee-icon-list">` with an icon before each text,
 * optionally a link per row.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class IconList extends WidgetBase {

	public function type(): string {
		return 'icon-list';
	}

	public function label(): string {
		return __( 'Icon list', 'wee-builder' );
	}

	public function schema(): array {
		$default = array();

		foreach ( array( 'Unlimited projects', 'Priority support', 'Free updates' ) as $text ) {
			$default[] = array(
				'icon' => 'check',
				'text' => $text,
				'link' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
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
				),
				'default'     => $default,
			),
			$this->f_select(
				'layout',
				__( 'Layout', 'wee-builder' ),
				array(
					'stack'  => __( 'Stacked', 'wee-builder' ),
					'inline' => __( 'Inline', 'wee-builder' ),
				),
				'stack'
			),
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
			$attrs = $this->link_attrs( $row['link'] ?? null );
			$label = '<span class="wee-icon-list__text">' . esc_html( $text ) . '</span>';

			$html .= '<li class="wee-icon-list__item">' . ( '' !== $attrs ? '<a class="wee-icon-list__link"' . $attrs . '>' . $icon . $label . '</a>' : $icon . $label ) . '</li>';
		}

		if ( '' === $html ) {
			return '';
		}

		return '<ul class="wee-icon-list wee-icon-list--' . $this->pick( $node, 'layout', array( 'stack', 'inline' ) ) . '">' . $html . '</ul>';
	}
}
