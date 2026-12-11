<?php
/**
 * Progress bar element: a label, a value and a bar filled to 0-100%.
 *
 * Uses role="progressbar" with aria-valuenow; the fill width is inline, so it
 * works without JavaScript.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class ProgressBar extends WidgetBase {

	public function type(): string {
		return 'progress-bar';
	}

	public function label(): string {
		return __( 'Progress bar', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'title', __( 'Label', 'wee-builder' ), __( 'Skill', 'wee-builder' ) ),
			$this->f_number( 'value', __( 'Value', 'wee-builder' ), 75, 0, 100, '%' ),
			$this->f_toggle( 'showValue', __( 'Show the value', 'wee-builder' ), true ),
			$this->f_toggle( 'striped', __( 'Striped', 'wee-builder' ), false ),
			$this->f_select( 'valuePos', __( 'Value position', 'wee-builder' ), self::POSITIONS, 'above' ),
			$this->f_toggle( 'showMax', __( 'Show the maximum value (100%)', 'wee-builder' ), false ),
			$this->f_select( 'maxPos', __( 'Maximum value position', 'wee-builder' ), self::POSITIONS, 'on' ),
		);
	}

	/** Value positions (Avada: Above Bar, On Bar, Below Bar). */
	private const POSITIONS = array(
		'above' => 'Above the bar',
		'on'    => 'On the bar',
		'below' => 'Below the bar',
	);

	public function render( array $node, string $children_html ): string {
		$title = $this->string( $node, 'title' );
		$value = $this->int( $node, 'value', 75, 0, 100 );
		$show  = $this->flag( $node, 'showValue' );
		$vpos  = $this->pick( $node, 'valuePos', array_keys( self::POSITIONS ) );
		$max   = $this->flag( $node, 'showMax' );
		$mpos  = $this->pick( $node, 'maxPos', array_keys( self::POSITIONS ) );
		$val   = static function ( string $where ) use ( $show, $vpos, $value ): string {
			return $show && $vpos === $where ? '<span class="wee-progress__value wee-progress__value--' . $where . '">' . $value . '%</span>' : '';
		};
		$top   = static function ( string $where ) use ( $max, $mpos ): string {
			return $max && $mpos === $where ? '<span class="wee-progress__max wee-progress__max--' . $where . '" aria-hidden="true">100%</span>' : '';
		};
		$right = $val( 'above' ) . $top( 'above' );
		$head  = '' !== $title || '' !== $right
			? '<div class="wee-progress__head"><span class="wee-progress__label">' . esc_html( $title ) . '</span>' . ( '' !== $right ? '<span class="wee-progress__nums">' . $right . '</span>' : '' ) . '</div>'
			: '';
		$below = $val( 'below' ) . $top( 'below' );
		$onbar = '' !== $val( 'on' ) . $top( 'on' );

		return '<div class="wee-progress' . ( $this->flag( $node, 'striped' ) ? ' wee-progress--striped' : '' ) . ( $onbar ? ' wee-progress--onbar' : '' ) . '">' . $head
			. '<div class="wee-progress__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' . $value . '"' . ( '' !== $title ? ' aria-label="' . esc_attr( $title ) . '"' : '' ) . '>'
			. '<div class="wee-progress__fill" style="width:' . $value . '%">' . $val( 'on' ) . '</div>' . $top( 'on' ) . '</div>'
			. ( '' !== $below ? '<div class="wee-progress__below" style="--wee-progress:' . $value . '%">' . $below . '</div>' : '' ) . '</div>';
	}
}
