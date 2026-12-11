<?php
/**
 * Alert element (Avada parity, patch 292): a message box in four kinds, with an optional icon
 * and close button. Colours, alignment, text case, shadow, border and corners come from
 * WeellooW Options > Builder Elements > Alert.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Support\RichText;

defined( 'ABSPATH' ) || exit;

final class Alert extends WidgetBase {

	private const ICONS = array(
		'general' => 'info',
		'error'   => 'x',
		'success' => 'check',
		'notice'  => 'info',
	);

	public function type(): string {
		return 'alert';
	}

	public function label(): string {
		return __( 'Alert', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_select(
				'kind',
				__( 'Alert type', 'wee-builder' ),
				array(
					'general' => __( 'General', 'wee-builder' ),
					'error'   => __( 'Error', 'wee-builder' ),
					'success' => __( 'Success', 'wee-builder' ),
					'notice'  => __( 'Notice', 'wee-builder' ),
				),
				'general'
			),
			array(
				'key'     => 'text',
				'label'   => __( 'Message', 'wee-builder' ),
				'type'    => 'richtext',
				'default' => __( 'This is an alert message.', 'wee-builder' ),
			),
			$this->f_toggle( 'showIcon', __( 'Show icon', 'wee-builder' ), true ),
			$this->f_select(
				'dismiss',
				__( 'Dismiss button', 'wee-builder' ),
				array(
					'boxed'   => __( 'Boxed', 'wee-builder' ),
					'floated' => __( 'Floated', 'wee-builder' ),
					'no'      => __( 'None', 'wee-builder' ),
				),
				'boxed'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$kind    = $this->pick( $node, 'kind', array_keys( self::ICONS ) );
		$dismiss = $this->pick( $node, 'dismiss', array( 'boxed', 'floated', 'no' ) );
		$text    = RichText::kses( $this->string( $node, 'text' ) );

		if ( '' === trim( wp_strip_all_tags( $text ) ) ) {
			return '';
		}

		return '<div class="wee-alert wee-alert--' . $kind . ' wee-alert--dismiss-' . $dismiss . '" role="' . ( 'error' === $kind ? 'alert' : 'status' ) . '">'
			. ( $this->flag( $node, 'showIcon' ) ? '<span class="wee-alert__icon" aria-hidden="true">' . Icon::svg( self::ICONS[ $kind ] ) . '</span>' : '' )
			. '<div class="wee-alert__text">' . $text . '</div>'
			. ( 'no' !== $dismiss ? '<button type="button" class="wee-alert__close" aria-label="' . esc_attr__( 'Close', 'wee-builder' ) . '" onclick="this.parentNode.hidden=true">&times;</button>' : '' )
			. '</div>';
	}
}
