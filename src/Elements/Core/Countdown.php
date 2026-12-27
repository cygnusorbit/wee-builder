<?php
/**
 * Countdown element: days / hours / minutes / seconds to a date. The server
 * renders the current remainder; assets/widgets.js keeps it ticking.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class Countdown extends WidgetBase {

	public function type(): string {
		return 'countdown';
	}

	public function label(): string {
		return __( 'Countdown', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Date', 'wee-builder' ) => array(
					'target' => array( 1, __( 'End date', 'wee-builder' ) ),
					'timezone' => array( 1, '' ),
					'expired' => array( 1, __( 'Finished text', 'wee-builder' ) ),
				),
				__( 'Units', 'wee-builder' ) => array(
					'labels' => array( 2, __( 'Labels', 'wee-builder' ) ),
					'weeks' => array( 2, __( 'Weeks', 'wee-builder' ) ),
				),
				__( 'Heading', 'wee-builder' ) => array(
					'heading' => array( 1, '' ),
					'subheading' => array( 1, '' ),
				),
				__( 'Link', 'wee-builder' ) => array(
					'linkText' => array( 1, '' ),
					'link' => array( 1, '' ),
				),
			),
			array(
				'target' => __( 'YYYY-MM-DD HH:MM, site time.', 'wee-builder' ),
			),
			array(
				'timezone' => array(
					'site' => __( 'Site', 'wee-builder' ),
					'user' => __( 'Visitor', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		return array(
			$this->f_text( 'target', __( 'End date (YYYY-MM-DD HH:MM, site time)', 'wee-builder' ), gmdate( 'Y-m-d H:i', time() + 7 * DAY_IN_SECONDS ) ),
			$this->f_text( 'expired', __( 'Text when finished', 'wee-builder' ), __( 'The offer has ended.', 'wee-builder' ) ),
			$this->f_toggle( 'labels', __( 'Show the unit labels', 'wee-builder' ), true ),
			$this->f_toggle( 'weeks', __( 'Show weeks', 'wee-builder' ), false ),
			$this->f_text( 'heading', __( 'Heading', 'wee-builder' ), '' ),
			$this->f_text( 'subheading', __( 'Subheading', 'wee-builder' ), '' ),
			$this->f_text( 'linkText', __( 'Link text', 'wee-builder' ), '' ),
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
			$this->f_select(
				'timezone',
				__( 'Time zone', 'wee-builder' ),
				array(
					'site' => __( 'Site time zone', 'wee-builder' ),
					'user' => __( 'Visitor time zone', 'wee-builder' ),
				),
				'site'
			),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		$target = $this->string( $node, 'target' );
		$ts     = '' !== $target ? strtotime( $target . ' ' . wp_timezone_string() ) : false;

		if ( false === $ts ) {
			return '';
		}

		$left  = max( 0, $ts - time() );
		$weeks = $this->flag( $node, 'weeks' );
		$parts = $weeks ? array( 'weeks' => array( (int) floor( $left / WEEK_IN_SECONDS ), __( 'Weeks', 'wee-builder' ) ) ) : array();
		$parts = $parts + array(
			'days'    => array( (int) floor( ( $weeks ? $left % WEEK_IN_SECONDS : $left ) / DAY_IN_SECONDS ), __( 'Days', 'wee-builder' ) ),
			'hours'   => array( (int) floor( ( $left % DAY_IN_SECONDS ) / HOUR_IN_SECONDS ), __( 'Hours', 'wee-builder' ) ),
			'minutes' => array( (int) floor( ( $left % HOUR_IN_SECONDS ) / MINUTE_IN_SECONDS ), __( 'Minutes', 'wee-builder' ) ),
			'seconds' => array( (int) ( $left % MINUTE_IN_SECONDS ), __( 'Seconds', 'wee-builder' ) ),
		);
		$show  = $this->flag( $node, 'labels' );
		$html  = '';

		foreach ( $parts as $key => $part ) {
			$html .= '<div class="wee-countdown__unit"><span class="wee-countdown__num" data-wee-cd="' . $key . '">' . sprintf( '%02d', $part[0] ) . '</span>'
				. ( $show ? '<span class="wee-countdown__label">' . esc_html( $part[1] ) . '</span>' : '' ) . '</div>';
		}

		$local = 'user' === $this->string( $node, 'timezone' ) ? ' data-wee-countdown-local="' . esc_attr( gmdate( 'Y-m-d\TH:i', (int) strtotime( $target . ' UTC' ) ) ) . '"' : '';

		$heading = trim( $this->string( $node, 'heading' ) );
		$sub     = trim( $this->string( $node, 'subheading' ) );
		$text    = trim( $this->string( $node, 'linkText' ) );
		$attrs   = '' !== $text ? $this->link_attrs( $this->content( $node, 'link' ) ) : '';
		$head    = '' !== $heading . $sub
			? '<div class="wee-countdown__head">' . ( '' !== $heading ? '<h3 class="wee-countdown__heading">' . esc_html( $heading ) . '</h3>' : '' )
				. ( '' !== $sub ? '<p class="wee-countdown__subheading">' . esc_html( $sub ) . '</p>' : '' ) . '</div>'
			: '';
		$link    = '' !== $attrs ? '<a class="wee-countdown__link"' . $attrs . '>' . esc_html( $text ) . '</a>' : '';

		return '<div class="wee-countdown' . ( '' !== $head ? ' wee-countdown--has-head' : '' ) . '" data-wee-countdown="' . (int) $ts . '"' . $local . ' role="timer">'
			. $head . '<div class="wee-countdown__units">' . $html . '</div>' . $link
			. '<p class="wee-countdown__expired" hidden>' . esc_html( $this->string( $node, 'expired' ) ) . '</p></div>';
	}
}
