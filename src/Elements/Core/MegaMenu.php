<?php
/**
 * Mega Menu element (wee-patch-447): a header trigger (button or link) that opens a panel holding
 * any builder elements (the panel's children are containers, so columns, headings, icon boxes,
 * images and buttons all work). Opens on hover and keyboard focus, or on click (touch devices and
 * the "Click" option); Escape or a click outside closes it. assets/nav-menu.js adds the behaviour.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class MegaMenu extends WidgetBase {

	public function type(): string {
		return 'mega-menu';
	}

	public function label(): string {
		return __( 'Mega Menu', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function icon(): string {
		return 'nav-menu';
	}

	public function allowed_children(): ?array {
		return array( self::ANY ); // wee-patch-448: any element; add a container for columns.
	}

	public function scripts(): array {
		return array( Assets::NAV_MENU );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'label', __( 'Trigger text', 'wee-builder' ), __( 'Products', 'wee-builder' ) ),
			array(
				'key'     => 'link',
				'label'   => __( 'Trigger link (optional)', 'wee-builder' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
			$this->f_select(
				'openOn',
				__( 'Open on', 'wee-builder' ),
				array(
					'hover' => __( 'Hover and focus (click on touch screens)', 'wee-builder' ),
					'click' => __( 'Click', 'wee-builder' ),
				),
				'hover'
			),
			$this->f_select(
				'panelWidth',
				__( 'Panel width', 'wee-builder' ),
				array(
					'auto' => __( 'Fit content (min 320px)', 'wee-builder' ),
					'wide' => __( 'Wide (720px)', 'wee-builder' ),
					'full' => __( 'Full width of the header', 'wee-builder' ),
				),
				'auto'
			),
			$this->f_select(
				'panelAlign',
				__( 'Panel alignment', 'wee-builder' ),
				array(
					'left'   => __( 'Left edge of the trigger', 'wee-builder' ),
					'center' => __( 'Centred under the trigger', 'wee-builder' ),
					'right'  => __( 'Right edge of the trigger', 'wee-builder' ),
				),
				'left'
			),
			$this->f_select(
				'triggerStyle',
				__( 'Trigger style', 'wee-builder' ),
				array(
					'plain' => __( 'Plain', 'wee-builder' ),
					'bar'   => __( 'Bar (full-height cell, muted until open)', 'wee-builder' ),
				),
				'plain'
			),
			$this->f_toggle( 'caret', __( 'Arrow on the trigger', 'wee-builder' ), true ),
		);
	}

	public function placeholder( array $node ): string {
		return __( 'Mega Menu: add a container to the panel.', 'wee-builder' );
	}

	public function render( array $node, string $children_html ): string {
		$id     = 'wee-mega-' . $this->node_id( $node );
		$label  = $this->string( $node, 'label' );
		$open   = $this->pick( $node, 'openOn', array( 'hover', 'click' ) );
		$width  = $this->pick( $node, 'panelWidth', array( 'auto', 'wide', 'full' ) );
		$align  = $this->pick( $node, 'panelAlign', array( 'left', 'center', 'right' ) );
		$style  = $this->pick( $node, 'triggerStyle', array( 'plain', 'bar' ) );
		$caret  = $this->flag( $node, 'caret' );
		$link   = 'hover' === $open ? Markup::link_attributes( $this->content( $node, 'link' ) ) : '';
		$class  = 'wee-mega wee-mega--w-' . $width . ' wee-mega--a-' . $align . ' wee-mega--on-' . $open . ' wee-mega--t-' . $style . ( $caret ? ' wee-mega--caret' : '' );
		$inner  = '<span class="wee-mega__label">' . esc_html( $label ) . '</span>';
		$aria   = ' aria-haspopup="true" aria-expanded="false" aria-controls="' . esc_attr( $id ) . '"';
		$button = '' !== $link
			? '<a class="wee-mega__trigger"' . $link . $aria . '>' . $inner . '</a>'
			: '<button type="button" class="wee-mega__trigger"' . $aria . '>' . $inner . '</button>';

		return '<div class="' . esc_attr( $class ) . '" data-wee-mega>'
			. $button
			. '<div class="wee-mega__panel" id="' . esc_attr( $id ) . '" role="region" aria-label="' . esc_attr( '' !== $label ? $label : __( 'Menu', 'wee-builder' ) ) . '">' . $children_html . '</div>'
			. '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'panelWidth', 'panelAlign', 'triggerStyle' );
	}
}
