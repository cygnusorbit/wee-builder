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
		$panel = array(
			$this->f_toggle( 'x', __( 'X', 'wee-builder' ), true ),
			$this->f_toggle( 'facebook', __( 'Facebook', 'wee-builder' ), true ),
			$this->f_toggle( 'linkedin', __( 'LinkedIn', 'wee-builder' ), true ),
			$this->f_toggle( 'reddit', __( 'Reddit', 'wee-builder' ), false ),
			$this->f_toggle( 'bluesky', __( 'Bluesky', 'wee-builder' ), false ),
			$this->f_toggle( 'whatsapp', __( 'WhatsApp', 'wee-builder' ), false ),
			$this->f_toggle( 'pinterest', __( 'Pinterest', 'wee-builder' ), false ),
			$this->f_toggle( 'telegram', __( 'Telegram', 'wee-builder' ), false ),
			$this->f_toggle( 'email', __( 'Email', 'wee-builder' ), true ),
			$this->f_toggle( 'copy', __( 'Copy link', 'wee-builder' ), true ),
			$this->f_select(
				'layout',
				__( 'Layout', 'wee-builder' ),
				array(
					'pills' => __( 'Pills', 'wee-builder' ),
					'bar'   => __( 'Joined bar', 'wee-builder' ),
					'round' => __( 'Round icons', 'wee-builder' ),
				),
				'pills'
			),
			$this->f_text( 'label', __( 'Bar label (joined bar)', 'wee-builder' ), '' ),
			array(
				'key'     => 'buttonBg',
				'label'   => __( 'Button background (joined bar)', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'lineColor',
				'label'   => __( 'Line colour (joined bar)', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'hoverBg',
				'label'   => __( 'Hover background (joined bar)', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'hoverColor',
				'label'   => __( 'Hover text colour (joined bar)', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
		);

		$help = array(
			'label' => __( 'Shown with the joined bar and round icons.', 'wee-builder' ),
		);
		foreach ( $panel as $i => $field ) {
			if ( isset( $help[ $field['key'] ] ) ) {
				$panel[ $i ]['help'] = $help[ $field['key'] ];
			}
		}

		return self::panel_layout( // wee-patch-1453
			$panel,
			array(
				__( 'Networks', 'wee-builder' ) => array(
					'x' => array( 2, '' ),
					'facebook' => array( 2, '' ),
					'linkedin' => array( 2, '' ),
					'reddit' => array( 2, '' ),
					'bluesky' => array( 2, '' ),
					'whatsapp' => array( 2, '' ),
					'pinterest' => array( 2, '' ),
					'telegram' => array( 2, '' ),
					'email' => array( 2, '' ),
					'copy' => array( 2, '' ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'layout' => array( 1, '' ),
					'label' => array( 1, __( 'Label', 'wee-builder' ) ),
				),
				__( 'Joined bar colours', 'wee-builder' ) => array(
					'buttonBg' => array( 1, __( 'Button background', 'wee-builder' ) ),
					'lineColor' => array( 1, __( 'Line', 'wee-builder' ) ),
					'hoverBg' => array( 1, __( 'Hover background', 'wee-builder' ) ),
					'hoverColor' => array( 1, __( 'Hover text', 'wee-builder' ) ),
				),
			)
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
			'reddit'   => array( __( 'Reddit', 'wee-builder' ), 'https://www.reddit.com/submit?url=' . $url . '&title=' . $title ),
			'bluesky'  => array( __( 'Bluesky', 'wee-builder' ), 'https://bsky.app/intent/compose?text=' . $title . '%20' . $url ),
			'whatsapp' => array( __( 'WhatsApp', 'wee-builder' ), 'https://api.whatsapp.com/send?text=' . $title . '%20' . $url ),
			'pinterest' => array( __( 'Pinterest', 'wee-builder' ), 'https://pinterest.com/pin/create/button/?url=' . $url ),
			'telegram' => array( __( 'Telegram', 'wee-builder' ), 'https://t.me/share/url?url=' . $url . '&text=' . $title ),
			'email'    => array( __( 'Email', 'wee-builder' ), 'mailto:?subject=' . $title . '&body=' . $url ),
		);
		$bar   = 'bar' === $this->content( $node, 'layout' );
		$round = 'round' === $this->content( $node, 'layout' ); // wee-patch-871
		$html  = '';

		if ( $bar ) {
			// Joined bar: Copy link first, then X, Reddit, Bluesky, LinkedIn like the reference.
			$order = array( 'x', 'facebook', 'reddit', 'bluesky', 'linkedin', 'email' );
			$links = array_replace( array_flip( $order ), $links );
		}

		if ( $round ) {
			$glyphs = array( 'x' => 'X', 'facebook' => 'f', 'linkedin' => 'in', 'reddit' => 'r', 'bluesky' => 'b', 'whatsapp' => 'w', 'pinterest' => 'p', 'telegram' => 't', 'email' => '@' );
			$label  = mb_substr( (string) $this->content( $node, 'label' ), 0, 40 );
			$links  = array_replace( array_flip( array( 'facebook', 'x', 'linkedin', 'reddit', 'bluesky', 'whatsapp', 'pinterest', 'telegram', 'email' ) ), $links ); // wee-patch-873

			foreach ( $links as $key => $link ) {
				if ( $this->flag( $node, $key ) ) {
					$html .= '<a class="wee-share__btn wee-share__btn--' . $key . '" href="' . esc_url( $link[1], array( 'https', 'mailto' ) ) . '" target="_blank" rel="noopener noreferrer" aria-label="' . esc_attr( $link[0] ) . '"><span aria-hidden="true">' . esc_html( $glyphs[ $key ] ?? '' ) . '</span></a>';
				}
			}

			if ( $this->flag( $node, 'copy' ) ) {
				$html .= '<button type="button" class="wee-share__btn wee-share__btn--copy" data-wee-copy-url="' . esc_url( rawurldecode( $url ) ) . '" data-label="' . esc_attr__( 'Copy link', 'wee-builder' ) . '" data-done="' . esc_attr__( 'Copied', 'wee-builder' ) . '" aria-label="' . esc_attr__( 'Copy link', 'wee-builder' ) . '"><span aria-hidden="true">#</span></button>';
			}

			return '' === $html ? '' : '<div class="wee-share wee-share--round">' . ( '' !== $label ? '<span class="wee-share__label">' . esc_html( $label ) . '</span>' : '' ) . $html . '</div>';
		}

		foreach ( $links as $key => $link ) {
			if ( $this->flag( $node, $key ) ) {
				$html .= '<a class="wee-share__btn wee-share__btn--' . $key . '" href="' . esc_url( $link[1], array( 'https', 'mailto' ) ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( $link[0] ) . '</a>';
			}
		}

		$copy_icon = $bar ? '<span class="wee-w-icon" aria-hidden="true">' . Icon::svg( 'copy' ) . '</span>' : '';

		if ( $this->flag( $node, 'copy' ) ) {
			$copy = '<button type="button" class="wee-share__btn wee-share__btn--copy" data-wee-copy-url="' . esc_url( rawurldecode( $url ) ) . '" data-label="' . esc_attr__( 'Copy link', 'wee-builder' ) . '" data-done="' . esc_attr__( 'Copied', 'wee-builder' ) . '">' . $copy_icon . '<span class="wee-share__t">' . esc_html__( 'Copy link', 'wee-builder' ) . '</span></button>';
			$html = $bar ? $copy . $html : $html . $copy;
		}

		if ( $bar ) {
			$label = mb_substr( (string) $this->content( $node, 'label' ), 0, 40 );
			$vars  = '';

			foreach ( array( 'buttonBg' => '--wee-share-bg', 'lineColor' => '--wee-share-line', 'hoverBg' => '--wee-share-hover-bg', 'hoverColor' => '--wee-share-hover-fg' ) as $key => $var ) {
				$val = trim( (string) $this->content( $node, $key ) );

				if ( '' !== $val && preg_match( '/^(#[0-9a-f]{3,8}|rgba?\([0-9., %]+\)|var\(--[a-z0-9-]+\))$/i', $val ) ) {
					$vars .= $var . ':' . $val . ';';
				}
			}

			return '' === $html ? '' : '<div class="wee-share wee-share--bar"' . ( '' !== $vars ? ' style="' . esc_attr( $vars ) . '"' : '' ) . '>'
				. ( '' !== $label ? '<span class="wee-share__label">' . esc_html( $label ) . '</span>' : '' ) . $html . '</div>';
		}

		return '' === $html ? '' : '<div class="wee-share">' . $html . '</div>';
	}
}
