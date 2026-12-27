<?php
/**
 * Before / after element: two images, a divider you drag (a native
 * <input type="range">, so the keyboard and screen readers work).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class BeforeAfter extends WidgetBase {

	public function type(): string {
		return 'before-after';
	}

	public function label(): string {
		return __( 'Before / after', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Images', 'wee-builder' ) => array(
					'before' => array( 1, __( 'Before', 'wee-builder' ) ),
					'after' => array( 1, __( 'After', 'wee-builder' ) ),
					'labelBefore' => array( 1, '' ),
					'labelAfter' => array( 1, '' ),
				),
				__( 'Labels', 'wee-builder' ) => array(
					'labelPlacement' => array( 1, __( 'Placement', 'wee-builder' ) ),
					'labelHover' => array( 1, __( 'On hover', 'wee-builder' ) ),
				),
				__( 'Handle', 'wee-builder' ) => array(
					'handle' => array( 1, __( 'Design', 'wee-builder' ) ),
					'orientation' => array( 1, __( 'Direction', 'wee-builder' ) ),
					'movement' => array( 1, __( 'Movement', 'wee-builder' ) ),
					'start' => array( 1, '' ),
				),
			),
			array(),
			array(
				'labelPlacement' => array(
					'image-centered' => __( 'Centred', 'wee-builder' ),
					'image-up-down' => __( 'Top, bottom', 'wee-builder' ),
					'out-image-up-down' => __( 'Outside', 'wee-builder' ),
				),
				'labelHover' => array(
					'together' => __( 'Show both', 'wee-builder' ),
					'individual' => __( 'Hovered one', 'wee-builder' ),
				),
				'handle' => array(
					'default' => __( 'Round', 'wee-builder' ),
					'square' => __( 'Square', 'wee-builder' ),
					'rectangle' => __( 'Rectangle', 'wee-builder' ),
				),
				'orientation' => array(
					'horizontal' => __( 'Horizontal', 'wee-builder' ),
					'vertical' => __( 'Vertical', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		$empty = array(
			'id'  => 0,
			'url' => '',
			'alt' => '',
		);

		return array(
			array(
				'key'     => 'before',
				'label'   => __( 'Before image', 'wee-builder' ),
				'type'    => 'image',
				'default' => $empty,
			),
			array(
				'key'     => 'after',
				'label'   => __( 'After image', 'wee-builder' ),
				'type'    => 'image',
				'default' => $empty,
			),
			$this->f_number( 'start', __( 'Start position', 'wee-builder' ), 50, 0, 100, '%' ),
			$this->f_text( 'labelBefore', __( 'Before label', 'wee-builder' ), '' ),
			$this->f_text( 'labelAfter', __( 'After label', 'wee-builder' ), '' ),
			$this->f_select( 'labelPlacement', __( 'Label placement', 'wee-builder' ), self::PLACEMENTS, 'image-centered' ),
			$this->f_select(
				'labelHover',
				__( 'Labels on hover', 'wee-builder' ),
				array(
					'together'   => __( 'Show both', 'wee-builder' ),
					'individual' => __( 'Show the one under the pointer', 'wee-builder' ),
				),
				'together'
			),
			$this->f_select( 'handle', __( 'Handle design', 'wee-builder' ), self::HANDLES, 'default' ),
			$this->f_select(
				'orientation',
				__( 'Handle orientation', 'wee-builder' ),
				array(
					'horizontal' => __( 'Horizontal (drag left and right)', 'wee-builder' ),
					'vertical'   => __( 'Vertical (drag up and down)', 'wee-builder' ),
				),
				'horizontal'
			),
			$this->f_select(
				'movement',
				__( 'Handle movement', 'wee-builder' ),
				array(
					'drag_click' => __( 'Drag & Click', 'wee-builder' ),
					'drag'       => __( 'Drag Only', 'wee-builder' ),
					'hover'      => __( 'Hover', 'wee-builder' ),
				),
				'drag_click'
			),
		);
	}

	/** Label placements (Avada). */
	public const PLACEMENTS = array(
		'image-centered'    => 'Image Centered',
		'image-up-down'     => 'Image Up & Down',
		'out-image-up-down' => 'Outside Image Up & Down',
	);

	/** Handle designs (Avada). */
	public const HANDLES = array(
		'default'   => 'Circle With Arrows',
		'square'    => 'Square With Arrows',
		'rectangle' => 'Rectangle With Arrows',
		'arrows'    => 'Arrows',
		'diamond'   => 'Diamond',
		'circle'    => 'Single Circle',
	);

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		list( $before, $before_alt ) = $this->image_of( $node, 'before' );
		list( $after, $after_alt )   = $this->image_of( $node, 'after' );

		if ( '' === $before || '' === $after ) {
			return '';
		}

		$start  = $this->int( $node, 'start', 50, 0, 100 );
		$orient = $this->pick( $node, 'orientation', array( 'horizontal', 'vertical' ) );
		$move   = $this->pick( $node, 'movement', array( 'drag_click', 'drag', 'hover' ) );
		$handle = $this->pick( $node, 'handle', array_keys( self::HANDLES ) );
		$place  = $this->pick( $node, 'labelPlacement', array_keys( self::PLACEMENTS ) );
		$hover  = $this->pick( $node, 'labelHover', array( 'together', 'individual' ) );
		$l_bef  = trim( $this->string( $node, 'labelBefore' ) );
		$l_aft  = trim( $this->string( $node, 'labelAfter' ) );
		$label  = static function ( string $side, string $text ): string {
			return '' !== $text ? '<span class="wee-ba__label wee-ba__label--' . $side . '">' . esc_html( $text ) . '</span>' : '';
		};
		$arrows = 'circle' === $handle || 'diamond' === $handle ? '' : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 6l-5 6 5 6M15 6l5 6-5 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
		$out    = 'out-image-up-down' === $place;
		$class  = 'wee-ba wee-ba--' . $orient . ' wee-ba--handle-' . $handle . ' wee-ba--move-' . str_replace( '_', '-', $move ) . ' wee-ba--labels-' . $place . ' wee-ba--hover-' . $hover;
		$box    = '<div class="' . $class . '" data-wee-ba data-wee-ba-move="' . $move . '" data-wee-ba-orient="' . $orient . '" style="--wee-ba:' . $start . '%">'
			. '<img class="wee-ba__img wee-ba__img--after" src="' . $after . '" alt="' . esc_attr( $after_alt ) . '" loading="lazy" decoding="async">'
			. '<img class="wee-ba__img wee-ba__img--before" src="' . $before . '" alt="' . esc_attr( $before_alt ) . '" loading="lazy" decoding="async">'
			. '<span class="wee-ba__line" aria-hidden="true"><span class="wee-ba__handle">' . $arrows . '</span></span>'
			. ( $out ? '' : $label( 'before', $l_bef ) . $label( 'after', $l_aft ) )
			. '<input class="wee-ba__range" type="range" min="0" max="100" value="' . $start . '" aria-label="' . esc_attr__( 'Before and after position', 'wee-builder' ) . '">'
			. '</div>';

		// Outside labels sit above and below the picture, outside its rounded, clipped box.
		return $out && '' !== $l_bef . $l_aft
			? '<div class="wee-ba-wrap wee-ba-wrap--' . $orient . '">' . $label( 'before', $l_bef ) . $box . $label( 'after', $l_aft ) . '</div>'
			: $box;
	}

	/** wee-patch-1464: settings on the Style tab. */
	public function look_fields(): array {
		return array( 'labelPlacement', 'labelHover', 'handle', 'orientation', 'movement', 'start' );
	}
}
