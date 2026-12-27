<?php
/**
 * Instagram element (Avada parity, patch 297): the latest posts of the Instagram account
 * connected in WeellooW Options > Builder Elements > Instagram (fetched and cached by WeellooW).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class Instagram extends WidgetBase {

	public function type(): string {
		return 'instagram';
	}

	public function label(): string {
		return __( 'Instagram', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_number( 'number', __( 'Number of posts', 'wee-builder' ), 6, 1, 50 ),
			$this->f_number( 'columns', __( 'Columns', 'wee-builder' ), 3, 1, 8 ),
			$this->f_number( 'gap', __( 'Space between', 'wee-builder' ), 8, 0, 60, 'px' ),
			$this->f_toggle( 'captions', __( 'Show captions on hover', 'wee-builder' ), false ),
			$this->f_toggle( 'newTab', __( 'Open posts in a new tab', 'wee-builder' ), true ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$limit = $this->int( $node, 'number', 6, 1, 50 );

		/**
		 * Latest Instagram posts: list of array( url, image, caption, type ), or null when no account is connected.
		 *
		 * @param array|null $media Null.
		 * @param int        $limit Posts wanted.
		 */
		$media = apply_filters( 'wee_builder_instagram_media', null, $limit );

		if ( ! is_array( $media ) || array() === $media ) {
			return current_user_can( 'manage_options' ) ? '<p class="wee-instagram__notice">' . esc_html__( 'Instagram: connect an account in WeellooW Options > Builder Elements > Instagram (only administrators see this).', 'wee-builder' ) . '</p>' : '';
		}

		$tab  = $this->flag( $node, 'newTab' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
		$cap  = $this->flag( $node, 'captions' );
		$html = '';

		foreach ( array_slice( $media, 0, $limit ) as $m ) {
			if ( ! is_array( $m ) || empty( $m['image'] ) || empty( $m['url'] ) ) {
				continue;
			}

			$caption = isset( $m['caption'] ) ? wp_strip_all_tags( (string) $m['caption'] ) : '';
			$html   .= '<a class="wee-instagram__item" href="' . esc_url( $m['url'] ) . '"' . $tab . '>'
				. '<img class="wee-instagram__img" src="' . esc_url( $m['image'] ) . '" alt="' . esc_attr( wp_trim_words( $caption, 12, '…' ) ) . '" loading="lazy" decoding="async">'
				. ( $cap && '' !== $caption ? '<span class="wee-instagram__caption">' . esc_html( wp_trim_words( $caption, 20, '…' ) ) . '</span>' : '' )
				. ( 'VIDEO' === ( $m['type'] ?? '' ) ? '<span class="wee-instagram__video" aria-hidden="true">&#9654;</span>' : '' ) . '</a>';
		}

		return '' === $html ? '' : '<div class="wee-instagram" style="--wee-ig-cols:' . $this->int( $node, 'columns', 3, 1, 8 ) . ';--wee-ig-gap:' . $this->int( $node, 'gap', 8, 0, 60 ) . 'px">' . $html . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'gap' );
	}
}
