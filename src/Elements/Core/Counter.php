<?php
/**
 * Counter element: a number that counts from `start` to `end` when it
 * scrolls into view (assets/counter.js, enqueued only on pages that render
 * a counter), with a prefix, a suffix and a title.
 *
 * The printed HTML already holds the END value, so the number is right
 * without JavaScript, for search engines and with reduced motion:
 *
 *     <div class="wee-counter">
 *       <div class="wee-counter__value"><span class="wee-counter__prefix">$</span>
 *         <span class="wee-counter__number" data-wee-counter-start="0"
 *           data-wee-counter-end="100" data-wee-counter-duration="2000">100</span>
 *         <span class="wee-counter__suffix">+</span></div>
 *       <div class="wee-counter__title">Happy clients</div>
 *     </div>
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Counter extends Element {

	/**
	 * Largest number magnitude.
	 */
	public const LIMIT = 1000000000000;

	/**
	 * Longest animation (ms).
	 */
	public const MAX_DURATION = 20000;

	/**
	 * Highest live tick rate (numbers added per second).
	 */
	public const MAX_RATE = 100000;

	public function type(): string {
		return 'counter';
	}

	public function label(): string {
		return __( 'Counter', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. wee-patch-1467: help rows full width. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Number', 'wee-builder' ) => array(
					'start' => array( 2, __( 'Start', 'wee-builder' ) ),
					'end' => array( 2, __( 'End', 'wee-builder' ) ),
					'duration' => array( 1, '' ),
					'liveRate' => array( 1, __( 'Live rate', 'wee-builder' ) ),
					'separator' => array( 1, '' ),
				),
				__( 'Text', 'wee-builder' ) => array(
					'prefix' => array( 2, '' ),
					'suffix' => array( 2, '' ),
					'title' => array( 1, '' ),
					'icon' => array( 1, '' ),
				),
			),
			array(
				'liveRate' => __( 'Keeps counting after the animation.', 'wee-builder' ),
			),
			array(),
		);
	}

	protected function raw_schema(): array {
		return array(
			array(
				'key'     => 'start',
				'label'   => __( 'Start number', 'wee-builder' ),
				'type'    => 'number',
				'min'     => -self::LIMIT,
				'max'     => self::LIMIT,
				'step'    => 1,
				'default' => 0,
			),
			array(
				'key'     => 'end',
				'label'   => __( 'End number', 'wee-builder' ),
				'type'    => 'number',
				'min'     => -self::LIMIT,
				'max'     => self::LIMIT,
				'step'    => 1,
				'default' => 100,
			),
			array(
				'key'     => 'duration',
				'label'   => __( 'Duration', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => self::MAX_DURATION,
				'step'    => 1,
				'unit'    => 'ms',
				'default' => 2000,
			),
			array(
				'key'     => 'separator',
				'label'   => __( 'Thousands separator', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
			array(
				'key'     => 'liveRate',
				'label'   => __( 'Keep counting after the animation', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => self::MAX_RATE,
				'step'    => 1,
				'unit'    => '/s',
				'default' => 0,
			),
			array(
				'key'     => 'prefix',
				'label'   => __( 'Prefix', 'wee-builder' ),
				'type'    => 'text',
				'default' => '',
			),
			array(
				'key'     => 'suffix',
				'label'   => __( 'Suffix', 'wee-builder' ),
				'type'    => 'text',
				'default' => '',
			),
			array(
				'key'     => 'title',
				'label'   => __( 'Title', 'wee-builder' ),
				'type'    => 'text',
				'default' => __( 'Happy clients', 'wee-builder' ),
			),
			array(
				'key'     => 'icon',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => '',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border', 'align', 'counter' );
	}

	public function scripts(): array {
		return array( Assets::COUNTER );
	}

	/**
	 * Integer content value within the limits.
	 *
	 * @param array<string,mixed> $node Node.
	 */
	private function int( array $node, string $key, int $fallback, int $min, int $max ): int {
		$value = $this->content( $node, $key );

		return is_int( $value ) ? max( $min, min( $max, $value ) ) : $fallback;
	}

	public function render( array $node, string $children_html ): string {
		$start    = $this->int( $node, 'start', 0, -self::LIMIT, self::LIMIT );
		$end      = $this->int( $node, 'end', 100, -self::LIMIT, self::LIMIT );
		$duration = $this->int( $node, 'duration', 2000, 0, self::MAX_DURATION );
		$rate     = $this->int( $node, 'liveRate', 0, 0, self::MAX_RATE );
		$sep      = true === $this->content( $node, 'separator' );
		$prefix   = $this->string( $node, 'prefix' );
		$suffix   = $this->string( $node, 'suffix' );
		$title    = $this->string( $node, 'title' );

		$value = ( '' !== $prefix ? '<span class="wee-counter__prefix">' . esc_html( $prefix ) . '</span>' : '' )
			. '<span class="wee-counter__number" data-wee-counter-start="' . $start . '" data-wee-counter-end="' . $end . '" data-wee-counter-duration="' . $duration . '"' . ( $rate > 0 ? ' data-wee-counter-rate="' . $rate . '"' : '' ) . ( $sep ? ' data-wee-counter-sep="1"' : '' ) . '>' . ( $sep ? number_format( $end, 0, '.', ',' ) : $end ) . '</span>'
			. ( '' !== $suffix ? '<span class="wee-counter__suffix">' . esc_html( $suffix ) . '</span>' : '' );

		$slug = $this->string( $node, 'icon' );
		$svg  = '' !== $slug ? Icon::svg( $slug ) : '';

		return '<div class="wee-counter"><div class="wee-counter__value">' . ( '' !== $svg ? '<span class="wee-counter__icon" aria-hidden="true">' . $svg . '</span>' : '' ) . $value . '</div>'
			. ( '' !== $title ? '<div class="wee-counter__title">' . esc_html( $title ) . '</div>' : '' )
			. '</div>';
	}
}
