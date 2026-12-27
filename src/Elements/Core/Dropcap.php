<?php
/**
 * Dropcap element (Avada parity, patch 292): a paragraph whose first letter is large,
 * optionally in a box. Colours come from WeellooW Options > Builder Elements > Dropcap.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Dropcap extends WidgetBase {

	public function type(): string {
		return 'dropcap';
	}

	public function label(): string {
		return __( 'Dropcap', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_area( 'text', __( 'Paragraph', 'wee-builder' ), __( 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante.', 'wee-builder' ) ),
			$this->f_toggle( 'boxed', __( 'Boxed', 'wee-builder' ), false ),
			$this->f_number( 'radius', __( 'Box corner radius', 'wee-builder' ), 0, 0, 50, 'px' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$text = trim( $this->string( $node, 'text' ) );

		if ( '' === $text ) {
			return '';
		}

		$first = mb_substr( $text, 0, 1 );
		$rest  = mb_substr( $text, 1 );
		$boxed = $this->flag( $node, 'boxed' );
		$style = $boxed && $this->int( $node, 'radius', 0, 0, 50 ) > 0 ? ' style="border-radius:' . $this->int( $node, 'radius', 0, 0, 50 ) . 'px"' : '';

		return '<p class="wee-dropcap' . ( $boxed ? ' wee-dropcap--boxed' : '' ) . '"><span class="wee-dropcap__letter"' . $style . '>' . esc_html( $first ) . '</span>' . esc_html( $rest ) . '</p>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'radius' );
	}
}
