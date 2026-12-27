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

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Tabs', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'orientation' => array( 1, '' ),
					'autoplay' => array( 1, __( 'Auto rotate', 'wee-builder' ) ),
					'interval' => array( 1, __( 'Interval', 'wee-builder' ) ),
				),
				__( 'Small screens', 'wee-builder' ) => array(
					'mobileMode' => array( 1, __( 'Show as', 'wee-builder' ) ),
					'mobileAt' => array( 1, __( 'Width', 'wee-builder' ) ),
					'sticky' => array( 1, __( 'Sticky tabs', 'wee-builder' ) ),
				),
			),
			array(
				'sticky' => __( 'Carousel only.', 'wee-builder' ),
			),
			array(
				'mobileMode' => array(
					'accordion' => __( 'Accordion', 'wee-builder' ),
					'toggle' => __( 'Toggles', 'wee-builder' ),
					'carousel' => __( 'Carousel', 'wee-builder' ),
					'tabs' => __( 'Keep tabs', 'wee-builder' ),
				),
				'mobileAt' => array(
					'medium' => __( 'Up to 1024px', 'wee-builder' ),
					'small' => __( 'Up to 640px', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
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
			array(
				'key'     => 'autoplay',
				'label'   => __( 'Auto rotate tabs', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
			array(
				'key'     => 'interval',
				'label'   => __( 'Rotation interval', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 1000,
				'max'     => 20000,
				'step'    => 500,
				'unit'    => 'ms',
				'default' => 5000,
			),
			array(
				'key'     => 'mobileMode',
				'label'   => __( 'On small screens', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'accordion' => __( 'Accordion (one open)', 'wee-builder' ),
					'toggle'    => __( 'Toggles (several open)', 'wee-builder' ),
					'carousel'  => __( 'Carousel (swipe the tabs)', 'wee-builder' ),
					'tabs'      => __( 'Keep the tabs', 'wee-builder' ),
				),
				'default' => 'accordion',
			),
			array(
				'key'     => 'mobileAt',
				'label'   => __( 'Small screens are', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'medium' => __( '1024px wide and less', 'wee-builder' ),
					'small'  => __( '640px wide and less', 'wee-builder' ),
				),
				'default' => 'medium',
			),
			array(
				'key'     => 'sticky',
				'label'   => __( 'Sticky tabs (carousel)', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
		);
	}

	/** Width (px) where the small-screen mode starts. */
	public const MOBILE_AT = array(
		'medium' => 1024,
		'small'  => 640,
	);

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

		$mode     = $this->string( $node, 'mobileMode' );
		$mode     = in_array( $mode, array( 'accordion', 'toggle', 'carousel', 'tabs' ), true ) ? $mode : 'accordion';
		$at       = self::MOBILE_AT[ 'small' === $this->string( $node, 'mobileAt' ) ? 'small' : 'medium' ];
		$interval = $this->content( $node, 'interval' );
		$interval = is_int( $interval ) ? max( 1000, min( 20000, $interval ) ) : 5000;
		$auto     = true === $this->content( $node, 'autoplay' );
		$sticky   = true === $this->content( $node, 'sticky' );
		$attrs    = ' data-wee-tabs-mobile="' . $mode . '" data-wee-tabs-at="' . $at . '"' . ( $auto ? ' data-wee-tabs-autoplay="' . $interval . '" style="--wee-tabs-interval:' . $interval . 'ms"' : '' );

		return '<div class="wee-tabs wee-tabs--' . $orientation . ( $sticky ? ' wee-tabs--sticky' : '' ) . '" data-wee-tabs' . $attrs . '>'
			. '<div class="wee-tabs__list" role="tablist" aria-orientation="' . $orientation . '">' . $tabs . '</div>'
			. $panels
			. '</div>';
	}
}
