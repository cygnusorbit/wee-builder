<?php
/**
 * Floating objects: a canvas of soft shapes that drift and, optionally, move away from the pointer
 * (assets/motion.js). Decorative (aria-hidden). Can fill the nearest section as a hero background.
 * Patch 352.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class FloatingObjects extends WidgetBase {

	public const DEFAULT_COLORS = '#7fb0ff,#ff8a70,#b69cff,#ffc14d,#3fe6ae,#ff7ab8';
	public const DEFAULT_RINGS  = '#3a56ff,#9d4cff,#00a873,#d4473a';

	public function type(): string {
		return 'floating-objects';
	}

	public function label(): string {
		return __( 'Floating objects', 'wee-builder' );
	}

	public function schema(): array {
		$panel = array(
			$this->f_number( 'count', __( 'Objects', 'wee-builder' ), 18, 4, 60 ),
			$this->f_select(
				'shapes',
				__( 'Shapes', 'wee-builder' ),
				array(
					'mixed'    => __( 'Mixed', 'wee-builder' ),
					'circle'   => __( 'Circles', 'wee-builder' ),
					'square'   => __( 'Squares', 'wee-builder' ),
					'ring'     => __( 'Rings', 'wee-builder' ),
					'triangle' => __( 'Triangles', 'wee-builder' ),
					'plus'     => __( 'Crosses', 'wee-builder' ),
					'tile'     => __( 'App tiles', 'wee-builder' ),
				),
				'mixed'
			),
			$this->f_text( 'colors', __( 'Colours', 'wee-builder' ), self::DEFAULT_COLORS ),
			$this->f_number( 'minSize', __( 'Smallest', 'wee-builder' ), 24, 8, 200, 'px' ),
			$this->f_number( 'maxSize', __( 'Largest', 'wee-builder' ), 64, 8, 300, 'px' ),
			$this->f_number( 'speed', __( 'Speed', 'wee-builder' ), 3, 1, 10 ),
			$this->f_toggle( 'orbit', __( 'Orbit rings', 'wee-builder' ), false ),
			$this->f_text( 'orbitColors', __( 'Ring colours', 'wee-builder' ), self::DEFAULT_RINGS ),
			$this->f_toggle( 'repel', __( 'Avoid pointer', 'wee-builder' ), true ),
			$this->f_toggle( 'asBackground', __( 'Section background', 'wee-builder' ), false ),
			$this->f_toggle( 'fullWidth', __( 'Full page width', 'wee-builder' ), false ),
			$this->f_number( 'height', __( 'Height', 'wee-builder' ), 420, 120, 1200, 'px' ),
		);

		$help = array(
			'colors' => __( 'Hex colours, comma separated.', 'wee-builder' ),
			'orbit' => __( 'Objects ride slow coloured rings.', 'wee-builder' ),
			'orbitColors' => __( 'Hex colours, comma separated.', 'wee-builder' ),
			'asBackground' => __( 'Fills the section behind its content.', 'wee-builder' ),
			'fullWidth' => __( 'Background only.', 'wee-builder' ),
			'height' => __( 'Not used as a background.', 'wee-builder' ),
		);
		foreach ( $panel as $i => $field ) {
			if ( isset( $help[ $field['key'] ] ) ) {
				$panel[ $i ]['help'] = $help[ $field['key'] ];
			}
		}

		return self::panel_layout( // wee-patch-1460
			$panel,
			array(
				__( 'Objects', 'wee-builder' ) => array(
					'count' => array( 2, '' ),
					'speed' => array( 2, '' ),
					'shapes' => array( 1, '' ),
					'colors' => array( 1, '' ),
				),
				__( 'Orbit rings', 'wee-builder' ) => array(
					'orbit' => array( 1, '' ),
					'orbitColors' => array( 1, '' ),
				),
				__( 'Behaviour', 'wee-builder' ) => array(
					'repel' => array( 1, '' ),
					'asBackground' => array( 1, '' ),
				),
				__( 'Size', 'wee-builder' ) => array(
					'minSize' => array( 2, '' ),
					'maxSize' => array( 2, '' ),
					'height' => array( 1, '' ),
					'fullWidth' => array( 1, '' ),
				),
			)
		);
	}

	public function scripts(): array {
		return array( Assets::MOTION );
	}

	/**
	 * Hex colours only (#rgb, #rrggbb, #rrggbbaa), at most 8; the defaults when none is valid.
	 *
	 * @return string[]
	 */
	private function colors( string $raw ): array {
		$out = array();

		foreach ( explode( ',', $raw ) as $part ) {
			$part = trim( $part );

			if ( 1 === preg_match( '/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/', $part ) ) {
				$out[] = $part;
			}

			if ( count( $out ) >= 8 ) {
				break;
			}
		}

		return array() === $out ? explode( ',', self::DEFAULT_COLORS ) : $out;
	}

	public function render( array $node, string $children_html ): string {
		$count  = $this->int( $node, 'count', 18, 4, 60 );
		$min    = $this->int( $node, 'minSize', 24, 8, 200 );
		$max    = max( $min, $this->int( $node, 'maxSize', 64, 8, 300 ) );
		$speed  = $this->int( $node, 'speed', 3, 1, 10 );
		$height = $this->int( $node, 'height', 420, 120, 1200 );
		$shapes = $this->pick( $node, 'shapes', array( 'mixed', 'circle', 'square', 'ring', 'triangle', 'plus', 'tile' ) );
		$repel  = $this->flag( $node, 'repel' );
		$bg     = $this->flag( $node, 'asBackground' );
		$full   = $bg && $this->flag( $node, 'fullWidth' );
		$colors = $this->colors( $this->string( $node, 'colors' ) );
		$orbit  = $this->flag( $node, 'orbit' );
		$rings  = $this->colors( '' !== $this->string( $node, 'orbitColors' ) ? $this->string( $node, 'orbitColors' ) : self::DEFAULT_RINGS );

		return '<div class="wee-float' . ( $bg ? ' wee-float--bg' : '' ) . '" data-wee-float data-count="' . $count . '" data-shapes="' . esc_attr( $shapes ) . '" data-colors="' . esc_attr( implode( ',', $colors ) )
			. '" data-orbit="' . ( $orbit ? '1' : '0' ) . '" data-rings="' . esc_attr( implode( ',', $rings ) )
			. '" data-min="' . $min . '" data-max="' . $max . '" data-speed="' . $speed . '" data-repel="' . ( $repel ? '1' : '0' ) . '" data-bg="' . ( $bg ? '1' : '0' ) . '" data-full="' . ( $full ? '1' : '0' )
			. '" style="--wee-float-h:' . $height . 'px" aria-hidden="true"><canvas></canvas></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'minSize', 'maxSize', 'fullWidth', 'height' );
	}
}
