<?php
/**
 * Audio element (Avada parity, patch 292): the browser's audio player for a file address.
 * Width, background, progress colour, light/dark controls, border and corners come from
 * WeellooW Options > Builder Elements > Audio.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class Audio extends WidgetBase {

	public function type(): string {
		return 'audio';
	}

	public function label(): string {
		return __( 'Audio', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'src',
				'label'   => __( 'Audio file address (MP3, OGG, WAV)', 'wee-builder' ),
				'type'    => 'url',
				'default' => '',
			),
			$this->f_toggle( 'loop', __( 'Loop', 'wee-builder' ), false ),
			$this->f_toggle( 'autoplay', __( 'Autoplay (most browsers block it with sound)', 'wee-builder' ), false ),
			$this->f_select(
				'preload',
				__( 'Preload', 'wee-builder' ),
				array(
					'metadata' => __( 'Metadata', 'wee-builder' ),
					'auto'     => __( 'Auto', 'wee-builder' ),
					'none'     => __( 'None', 'wee-builder' ),
				),
				'metadata'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$src = SafeUrl::esc( $this->string( $node, 'src' ) );

		if ( '' === $src ) {
			return '';
		}

		return '<div class="wee-audio"><audio class="wee-audio__player" src="' . $src . '" controls preload="' . $this->pick( $node, 'preload', array( 'metadata', 'auto', 'none' ) ) . '"'
			. ( $this->flag( $node, 'loop' ) ? ' loop' : '' ) . ( $this->flag( $node, 'autoplay' ) ? ' autoplay' : '' ) . '></audio></div>';
	}
}
