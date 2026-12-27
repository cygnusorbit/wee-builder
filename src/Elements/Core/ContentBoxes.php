<?php
/**
 * Content Boxes element (Avada Content Boxes): a grid of boxes, each with an icon, a title, a text and an
 * optional link, in one of six layouts. Colours, typography, spacing and borders come from the Style panel.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class ContentBoxes extends WidgetBase {

	private const LAYOUTS = array( 'icon-on-top', 'icon-on-side', 'icon-with-title', 'icon-boxed', 'clean-vertical', 'clean-horizontal' );

	public function type(): string {
		return 'content-boxes';
	}

	public function label(): string {
		return __( 'Content Boxes', 'wee-builder' );
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border', 'align' );
	}

	public function schema(): array {
		$default = array();

		foreach ( array(
			array( 'star', 'Fast setup', 'Start from a ready template and change what you need.' ),
			array( 'check', 'Built to last', 'Clean markup that stays quick as the site grows.' ),
			array( 'heart', 'Made to customise', 'Every part has settings, no code needed.' ),
		) as $box ) {
			$default[] = array(
				'icon'     => $box[0],
				'title'    => $box[1],
				'text'     => $box[2],
				'link'     => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
				'linkText' => '',
			);
		}

		$panel = array(
			$this->f_select(
				'layout',
				__( 'Layout', 'wee-builder' ),
				array(
					'icon-on-top'      => __( 'Icon on top', 'wee-builder' ),
					'icon-on-side'     => __( 'Icon on side', 'wee-builder' ),
					'icon-with-title'  => __( 'Icon with title', 'wee-builder' ),
					'icon-boxed'       => __( 'Icon boxed', 'wee-builder' ),
					'clean-vertical'   => __( 'Clean on top', 'wee-builder' ),
					'clean-horizontal' => __( 'Clean on side', 'wee-builder' ),
				),
				'icon-on-top'
			),
			$this->f_number( 'columns', __( 'Columns', 'wee-builder' ), 3, 1, 6 ),
			array(
				'key'     => 'iconColor',
				'label'   => __( 'Icon colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			$this->f_toggle( 'circle', __( 'Circle', 'wee-builder' ), false ),
			$this->f_toggle( 'outline', __( 'Outlined box', 'wee-builder' ), false ),
			$this->f_number( 'iconSize', __( 'Icon size', 'wee-builder' ), 32, 12, 96, 'px' ),
			array(
				'key'         => 'boxes',
				'label'       => __( 'Boxes', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => 12,
				'title_key'   => 'title',
				'item_schema' => array(
					array(
						'key'     => 'icon',
						'label'   => __( 'Icon', 'wee-builder' ),
						'type'    => 'icon',
						'default' => 'star',
					),
					$this->f_text( 'title', __( 'Title', 'wee-builder' ), __( 'Box title', 'wee-builder' ) ),
					$this->f_area( 'text', __( 'Text', 'wee-builder' ), '' ),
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
					$this->f_text( 'linkText', __( 'Link text', 'wee-builder' ), '' ),
				),
				'default'     => $default,
			),
		);

		return self::panel_layout( // wee-patch-1459
			$panel,
			array(
				__( 'Boxes', 'wee-builder' ) => array(
					'boxes' => array( 1, '' ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'layout' => array( 1, '' ),
					'columns' => array( 1, '' ),
				),
				__( 'Icon', 'wee-builder' ) => array(
					'iconColor' => array( 1, '' ),
					'iconSize' => array( 1, '' ),
					'circle' => array( 1, '' ),
					'outline' => array( 1, '' ),
				),
			)
		);
	}

	public function render( array $node, string $children_html ): string {
		$layout = $this->pick( $node, 'layout', self::LAYOUTS );
		$clean  = 0 === strpos( $layout, 'clean-' );
		$items  = '';

		foreach ( $this->rows( $node, 'boxes', 12 ) as $row ) {
			$title = trim( $this->cell( $row, 'title' ) );
			$text  = trim( $this->cell( $row, 'text' ) );

			if ( '' === $title && '' === $text ) {
				continue;
			}

			$icon = $clean ? '' : $this->icon_svg( $this->cell( $row, 'icon' ) );
			$attr = $this->link_attrs( $row['link'] ?? null );
			$more = trim( $this->cell( $row, 'linkText' ) );
			$link = '' !== $attr && '' !== $more ? '<a class="wee-content-box__link"' . $attr . '>' . esc_html( $more ) . '</a>' : '';

			$items .= '<div class="wee-content-box">'
				. ( '' !== $icon ? '<span class="wee-content-box__icon">' . $icon . '</span>' : '' )
				. '<div class="wee-content-box__body">'
				. ( '' !== $title ? '<h3 class="wee-content-box__title">' . esc_html( $title ) . '</h3>' : '' )
				. ( '' !== $text ? '<p class="wee-content-box__text">' . esc_html( $text ) . '</p>' : '' )
				. $link
				. '</div></div>';
		}

		if ( '' === $items ) {
			return '';
		}

		$cols  = $this->int( $node, 'columns', 3, 1, 6 );
		$size  = $this->int( $node, 'iconSize', 32, 12, 96 );
		$class = 'wee-content-boxes wee-content-boxes--' . $layout . ( $this->flag( $node, 'circle' ) ? ' wee-content-boxes--circle' : '' );

		$class .= $this->flag( $node, 'outline' ) ? ' wee-content-boxes--outline' : ''; // wee-patch-1274.
		$color  = trim( (string) ( $node['content']['iconColor'] ?? '' ) );
		$tint   = 1 === preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\))$/', $color ) ? ';--wee-accent:' . $color : '';

		return '<div class="' . esc_attr( $class ) . '" style="' . esc_attr( '--wee-cb-cols:' . $cols . ';--wee-cb-icon:' . $size . 'px' . $tint ) . '">' . $items . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'iconColor', 'iconSize', 'circle', 'outline' );
	}
}
