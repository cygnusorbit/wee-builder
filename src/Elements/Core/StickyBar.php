<?php
/**
 * Sticky Bar element (wee-patch-451): a bar that holds any elements (a compact menu, a logo and a button) and slides in at the top or bottom of the screen once the visitor has scrolled past a set distance. The page keeps its normal header.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class StickyBar extends WidgetBase {

	public function type(): string {
		return 'sticky-bar';
	}

	public function label(): string {
		return __( 'Sticky Bar', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function icon(): string {
		return 'nav-menu';
	}

	public function allowed_children(): ?array {
		return array( self::ANY );
	}

	public function scripts(): array {
		return array( Assets::SITE_UI );
	}

	public function schema(): array {
		return array(
			$this->f_number( 'showAfter', __( 'Show after scrolling (px)', 'wee-builder' ), 400, 0, 5000, 'px' ),
			$this->f_select( 'position', __( 'Position', 'wee-builder' ), array( 'top' => __( 'Top of the screen', 'wee-builder' ), 'bottom' => __( 'Bottom of the screen', 'wee-builder' ) ), 'top' ),
			$this->f_toggle( 'onlyScrollingUp', __( 'Show only while scrolling up', 'wee-builder' ), false ),
			$this->f_toggle( 'shadow', __( 'Shadow', 'wee-builder' ), true ),
		);
	}

	public function placeholder( array $node ): string {
		return __( 'Sticky Bar: add a container with your menu and button.', 'wee-builder' );
	}

	public function render( array $node, string $children_html ): string {
		$after = $this->int( $node, 'showAfter', 400, 0, 5000 );
		$pos   = $this->pick( $node, 'position', array( 'top', 'bottom' ) );
		$up    = $this->flag( $node, 'onlyScrollingUp' );
		$class = 'wee-sticky wee-sticky--' . $pos . ( $this->flag( $node, 'shadow' ) ? ' wee-sticky--shadow' : '' );

		return '<div class="' . esc_attr( $class ) . '" data-wee-sticky data-after="' . $after . '" data-up="' . ( $up ? '1' : '0' ) . '">' . $children_html . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'shadow' );
	}
}
