<?php
/**
 * Share buttons element: plain links to each network's share page for the
 * current page, plus an e-mail link and a Copy-link button (widgets.js).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class ShareButtons extends WidgetBase {

	public function type(): string {
		return 'share-buttons';
	}

	public function label(): string {
		return __( 'Share buttons', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_toggle( 'x', __( 'X', 'wee-builder' ), true ),
			$this->f_toggle( 'facebook', __( 'Facebook', 'wee-builder' ), true ),
			$this->f_toggle( 'linkedin', __( 'LinkedIn', 'wee-builder' ), true ),
			$this->f_toggle( 'email', __( 'Email', 'wee-builder' ), true ),
			$this->f_toggle( 'copy', __( 'Copy link', 'wee-builder' ), true ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	private function current_url(): string {
		$id  = get_queried_object_id();
		$url = $id > 0 ? get_permalink( $id ) : false;

		return is_string( $url ) && '' !== $url ? $url : home_url( '/' );
	}

	public function render( array $node, string $children_html ): string {
		$url   = rawurlencode( $this->current_url() );
		$title = rawurlencode( wp_strip_all_tags( get_the_title( get_queried_object_id() ) ) );
		$links = array(
			'x'        => array( __( 'X', 'wee-builder' ), 'https://twitter.com/intent/tweet?url=' . $url . '&text=' . $title ),
			'facebook' => array( __( 'Facebook', 'wee-builder' ), 'https://www.facebook.com/sharer/sharer.php?u=' . $url ),
			'linkedin' => array( __( 'LinkedIn', 'wee-builder' ), 'https://www.linkedin.com/sharing/share-offsite/?url=' . $url ),
			'email'    => array( __( 'Email', 'wee-builder' ), 'mailto:?subject=' . $title . '&body=' . $url ),
		);
		$html  = '';

		foreach ( $links as $key => $link ) {
			if ( $this->flag( $node, $key ) ) {
				$html .= '<a class="wee-share__btn wee-share__btn--' . $key . '" href="' . esc_url( $link[1], array( 'https', 'mailto' ) ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( $link[0] ) . '</a>';
			}
		}

		if ( $this->flag( $node, 'copy' ) ) {
			$html .= '<button type="button" class="wee-share__btn wee-share__btn--copy" data-wee-copy-url="' . esc_url( rawurldecode( $url ) ) . '" data-label="' . esc_attr__( 'Copy link', 'wee-builder' ) . '" data-done="' . esc_attr__( 'Copied', 'wee-builder' ) . '">' . esc_html__( 'Copy link', 'wee-builder' ) . '</button>';
		}

		return '' === $html ? '' : '<div class="wee-share">' . $html . '</div>';
	}
}
