<?php
/**
 * Tabs element: WAI-ARIA tabs (tablist / tab / tabpanel).
 *
 *     <div class="wee-tabs wee-tabs--horizontal" data-wee-tabs>
 *       <div class="wee-tabs__list" role="tablist" aria-orientation="horizontal">
 *         <button type="button" role="tab" class="wee-tabs__tab" id="wee-tab-<id>-0"
 *           aria-controls="wee-tabpanel-<id>-0" aria-selected="true" tabindex="0">One</button>
 *         <button ... aria-selected="false" tabindex="-1">Two</button>
 *       </div>
 *       <div class="wee-tabs__panel" role="tabpanel" id="wee-tabpanel-<id>-0"
 *         aria-labelledby="wee-tab-<id>-0" tabindex="0">...</div>
 *       <div class="wee-tabs__panel" ... hidden>...</div>
 *     </div>
 *
 * Without JavaScript the first tab's content is visible (the others carry
 * `hidden`); assets/tabs.js (enqueued only on pages with tabs) switches
 * panels on click and with the arrow keys, Home and End.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class Tabs extends PanelItems {

	/**
	 * Allowed orientations.
	 *
	 * @var string[]
	 */
	public const ORIENTATIONS = array( 'horizontal', 'vertical' );

	public function type(): string {
		return 'tabs';
	}

	public function label(): string {
		return __( 'Tabs', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->items_field( __( 'Tabs', 'wee-builder' ), __( 'Tab', 'wee-builder' ) ),
			array(
				'key'     => 'orientation',
				'label'   => __( 'Orientation', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'horizontal' => __( 'Horizontal', 'wee-builder' ),
					'vertical'   => __( 'Vertical', 'wee-builder' ),
				),
				'default' => 'horizontal',
			),
		);
	}

	public function scripts(): array {
		return array( Assets::TABS );
	}

	public function render( array $node, string $children_html ): string {
		$items = $this->items( $node );

		if ( array() === $items ) {
			return '';
		}

		$orientation = $this->string( $node, 'orientation' );
		$orientation = in_array( $orientation, self::ORIENTATIONS, true ) ? $orientation : 'horizontal';
		$base        = isset( $node['id'] ) && is_string( $node['id'] ) ? $node['id'] : 'tabs';
		$tabs        = '';
		$panels      = '';

		foreach ( $items as $i => $item ) {
			$tab_id   = 'wee-tab-' . $base . '-' . $i;
			$panel_id = 'wee-tabpanel-' . $base . '-' . $i;
			$first    = 0 === $i;

			$tabs .= '<button type="button" role="tab" class="wee-tabs__tab" id="' . esc_attr( $tab_id ) . '" aria-controls="' . esc_attr( $panel_id ) . '" aria-selected="' . ( $first ? 'true' : 'false' ) . '" tabindex="' . ( $first ? '0' : '-1' ) . '">'
				. esc_html( $item['title'] ) . '</button>';

			$panels .= '<div class="wee-tabs__panel" role="tabpanel" id="' . esc_attr( $panel_id ) . '" aria-labelledby="' . esc_attr( $tab_id ) . '" tabindex="0"' . ( $first ? '' : ' hidden' ) . '>'
				. $item['html'] . '</div>';
		}

		return '<div class="wee-tabs wee-tabs--' . $orientation . '" data-wee-tabs>'
			. '<div class="wee-tabs__list" role="tablist" aria-orientation="' . $orientation . '">' . $tabs . '</div>'
			. $panels
			. '</div>';
	}
}
