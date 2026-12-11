<?php
/**
 * Announcement bar element: one line with an optional link and a close
 * button that remembers the choice in localStorage (assets/widgets.js).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class AnnouncementBar extends WidgetBase {

	public function type(): string {
		return 'announcement-bar';
	}

	public function label(): string {
		return __( 'Announcement bar', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'text', __( 'Message', 'wee-builder' ), __( 'Launch week: 30% off every plan.', 'wee-builder' ) ),
			$this->f_text( 'linkText', __( 'Link text', 'wee-builder' ), __( 'See the offer', 'wee-builder' ) ),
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
			$this->f_toggle( 'dismissible', __( 'Let visitors close it', 'wee-builder' ), true ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function render( array $node, string $children_html ): string {
		$text = $this->string( $node, 'text' );

		if ( '' === $text ) {
			return '';
		}

		$label = $this->string( $node, 'linkText' );
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );
		$id    = 'wee-ann-' . $this->node_id( $node );

		return '<div class="wee-announce" data-wee-announce="' . esc_attr( $id ) . '" role="region" aria-label="' . esc_attr__( 'Announcement', 'wee-builder' ) . '"><p class="wee-announce__text">' . esc_html( $text )
			. ( '' !== $label && '' !== $attrs ? ' <a class="wee-announce__link"' . $attrs . '>' . esc_html( $label ) . '</a>' : '' ) . '</p>'
			. ( $this->flag( $node, 'dismissible' ) ? '<button type="button" class="wee-announce__close" aria-label="' . esc_attr__( 'Close', 'wee-builder' ) . '">&times;</button>' : '' ) . '</div>';
	}
}
