<?php
/**
 * Section Separator element (Avada parity, patch 292): a shape between two sections.
 * Border size, background and border colour come from
 * WeellooW Options > Builder Elements > Section Separator.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class SectionSeparator extends WidgetBase {

	/** Shapes drawn in a 100 x 10 box. */
	private const SHAPES = array(
		'triangle'     => 'M0 0H44L50 10L56 0H100',
		'big-triangle' => 'M0 0L50 10L100 0',
		'slant-left'   => 'M0 0L100 10',
		'slant-right'  => 'M0 10L100 0',
		'curved'       => 'M0 0Q50 20 100 0',
		'waves'        => 'M0 5Q12.5 0 25 5T50 5T75 5T100 5',
	);

	public function type(): string {
		return 'section-separator';
	}

	public function label(): string {
		return __( 'Section Separator', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_select(
				'shape',
				__( 'Style', 'wee-builder' ),
				array(
					'triangle'     => __( 'Triangle', 'wee-builder' ),
					'big-triangle' => __( 'Big triangle', 'wee-builder' ),
					'slant-left'   => __( 'Slant left', 'wee-builder' ),
					'slant-right'  => __( 'Slant right', 'wee-builder' ),
					'curved'       => __( 'Curved', 'wee-builder' ),
					'waves'        => __( 'Waves', 'wee-builder' ),
				),
				'triangle'
			),
			$this->f_number( 'height', __( 'Height', 'wee-builder' ), 40, 10, 300, 'px' ),
			$this->f_toggle( 'flip', __( 'Flip upside down', 'wee-builder' ), false ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$shape = $this->pick( $node, 'shape', array_keys( self::SHAPES ) );
		$path  = self::SHAPES[ $shape ];
		$fill  = in_array( $shape, array( 'big-triangle', 'curved' ), true ) ? $path . 'Z' : ( 'triangle' === $shape ? 'M0 0H44L50 10L56 0Z' : ( 'waves' === $shape ? $path . 'V0H0Z' : ( 'slant-left' === $shape ? 'M0 0L100 10V0Z' : 'M0 10L100 0H0Z' ) ) );

		return '<div class="wee-section-sep wee-section-sep--' . $shape . ( $this->flag( $node, 'flip' ) ? ' wee-section-sep--flip' : '' ) . '" style="height:' . $this->int( $node, 'height', 40, 10, 300 ) . 'px" aria-hidden="true">'
			. '<svg viewBox="0 0 100 10" preserveAspectRatio="none" focusable="false"><path class="wee-section-sep__fill" d="' . $fill . '"/><path class="wee-section-sep__line" d="' . $path . '" vector-effect="non-scaling-stroke"/></svg></div>';
	}
}
