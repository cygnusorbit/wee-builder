<?php
/**
 * Code block element: a monospace block with an optional file name and a
 * Copy button (assets/widgets.js; the block stays readable without it).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class CodeBlock extends WidgetBase {

	public function type(): string {
		return 'code-block';
	}

	public function label(): string {
		return __( 'Code block', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_area( 'code', __( 'Code', 'wee-builder' ), "npm install wee-builder\nnpm run build" ),
			$this->f_text( 'filename', __( 'File name', 'wee-builder' ), '' ),
			$this->f_toggle( 'copy', __( 'Show the Copy button', 'wee-builder' ), true ),
			$this->f_toggle( 'wrap', __( 'Wrap long lines', 'wee-builder' ), false ),
			$this->f_toggle( 'lineNumbers', __( 'Line numbers', 'wee-builder' ), false ),
			$this->f_text( 'copyText', __( 'Copy button text', 'wee-builder' ), '' ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		$code = $this->string( $node, 'code' );

		if ( '' === trim( $code ) ) {
			return '';
		}

		$name  = $this->string( $node, 'filename' );
		$copy  = $this->flag( $node, 'copy' );
		$label = trim( $this->string( $node, 'copyText' ) );
		$label = '' !== $label ? $label : __( 'Copy', 'wee-builder' );
		$bar   = '' !== $name || $copy
			? '<div class="wee-code__bar"><span class="wee-code__name">' . esc_html( $name ) . '</span>'
				. ( $copy ? '<button type="button" class="wee-code__copy" data-wee-copy data-label="' . esc_attr( $label ) . '" data-done="' . esc_attr__( 'Copied', 'wee-builder' ) . '">' . esc_html( $label ) . '</button>' : '' )
				. '</div>'
			: '';
		$lines = $this->flag( $node, 'lineNumbers' );
		$body  = esc_html( $code );

		if ( $lines ) {
			$body = '<span class="wee-code__line">' . implode( "</span>\n<span class=\"wee-code__line\">", explode( "\n", str_replace( "\r\n", "\n", $body ) ) ) . '</span>';
		}

		return '<div class="wee-code' . ( $this->flag( $node, 'wrap' ) ? ' wee-code--wrap' : '' ) . ( $lines ? ' wee-code--lines' : '' ) . '">' . $bar
			. '<pre class="wee-code__pre" tabindex="0"><code>' . $body . '</code></pre></div>';
	}
}
