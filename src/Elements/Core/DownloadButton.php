<?php
/**
 * Download button: one link that becomes "Download for macOS / Windows / Linux" from the visitor's
 * system (assets/motion.js). Without script, or on phones and unknown systems, it keeps the generic
 * label and the fallback link. Every URL goes through Support\SafeUrl. Patch 352.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class DownloadButton extends WidgetBase {

	public function type(): string {
		return 'download-button';
	}

	public function label(): string {
		return __( 'Download button', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'fallbackLabel', __( 'Label (generic)', 'wee-builder' ), __( 'Download', 'wee-builder' ) ),
			$this->f_text( 'label', __( 'Label when the system is known ({os} = name)', 'wee-builder' ), __( 'Download for {os}', 'wee-builder' ) ),
			$this->f_text( 'fallbackUrl', __( 'Link (generic)', 'wee-builder' ), '#' ),
			$this->f_text( 'macUrl', __( 'macOS link', 'wee-builder' ), '' ),
			$this->f_text( 'winUrl', __( 'Windows link', 'wee-builder' ), '' ),
			$this->f_text( 'linuxUrl', __( 'Linux link', 'wee-builder' ), '' ),
			array(
				'key'     => 'icon',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => '',
			),
		);
	}

	public function scripts(): array {
		return array( Assets::MOTION );
	}

	public function render( array $node, string $children_html ): string {
		$fallback = SafeUrl::esc( $this->string( $node, 'fallbackUrl' ) );
		$label    = mb_substr( $this->string( $node, 'label' ), 0, 60 );
		$attrs    = '';

		foreach ( array( 'mac' => 'macUrl', 'win' => 'winUrl', 'linux' => 'linuxUrl' ) as $os => $key ) {
			$url = SafeUrl::esc( $this->string( $node, $key ) );

			if ( '' !== $url ) {
				$attrs .= ' data-' . $os . '="' . $url . '"';
			}
		}

		$slug = $this->string( $node, 'icon' );
		$svg  = '' !== $slug && isset( Icon::ICONS[ $slug ] ) ? '<span class="wee-w-icon" aria-hidden="true">' . Icon::svg( $slug ) . '</span>' : '';

		return '<a class="wee-button wee-dl' . ( '' !== $svg ? ' wee-button--icon' : '' ) . '" data-wee-dl' . ( '' !== $fallback ? ' href="' . $fallback . '"' : '' ) . $attrs . ' data-label="' . esc_attr( '' !== $label ? $label : 'Download for {os}' ) . '">'
			. $svg . '<span class="wee-dl__t">' . esc_html( mb_substr( $this->string( $node, 'fallbackLabel' ), 0, 60 ) ) . '</span></a>';
	}
}
