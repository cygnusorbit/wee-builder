<?php
/**
 * Site Logo element: the site's custom logo (Customizer / theme
 * `custom_logo`), or the site title when there is none, linked to the home
 * page when "Link to home page" is on.
 *
 *     <div class="wee-site-logo"><a class="wee-site-logo__link" href="/" rel="home">
 *       <img class="wee-site-logo__img" ...></a></div>
 *
 * The maximum width (px) becomes the node's max-width.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class SiteLogo extends Element {

	public function type(): string {
		return 'site-logo';
	}

	public function label(): string {
		return __( 'Site Logo', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'logo',
				'label'   => __( 'Logo', 'wee-builder' ),
				'type'    => 'image',
				'default' => array(
					'id'  => 0,
					'url' => '',
					'alt' => '',
				),
				'help'    => __( 'Leave empty to use the logo set in the theme options.', 'wee-builder' ),
			),
			array(
				'key'     => 'linkHome',
				'label'   => __( 'Link to home page', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => true,
			),
			array(
				'key'     => 'maxWidth',
				'label'   => __( 'Maximum width in px (0 = full width)', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 1200,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0, // wee-patch-1383.
			),
			array(
				'key'     => 'height', // wee-patch-1411.
				'label'   => __( 'Logo height in px (0 = theme setting)', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 400,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'align' );
	}

	public function computed_style( array $node ): array {
		$width = $this->content( $node, 'maxWidth' );

		return is_int( $width ) && $width >= 16 && $width <= 1200 ? array( 'desktop' => array( 'maxWidth' => $width . 'px' ) ) : array();
	}

	public function render( array $node, string $children_html ): string {
		$name    = (string) get_bloginfo( 'name' );
		$logo_id = (int) get_theme_mod( 'custom_logo' );
		$inner   = '';

		// wee-patch-1374: a theme's own logo setting comes first.
		$own   = $this->content( $node, 'logo' ); // wee-patch-1378.
		$inner = is_array( $own ) && ! empty( $own['url'] )
			? '<img class="wee-site-logo__img" src="' . esc_url( (string) $own['url'] ) . '" alt="' . esc_attr( $name ) . '" decoding="async">'
			: (string) apply_filters( 'wee_builder_site_logo_img', '', $name );

		if ( '' === $inner && $logo_id > 0 ) {
			$alt   = trim( (string) get_post_meta( $logo_id, '_wp_attachment_image_alt', true ) );
			$inner = (string) wp_get_attachment_image(
				$logo_id,
				'full',
				false,
				array(
					'class'    => 'wee-site-logo__img',
					'alt'      => '' !== $alt ? $alt : $name,
					'decoding' => 'async',
				)
			);
		}

		if ( '' === $inner ) {
			$inner = '<span class="wee-site-logo__title">' . esc_html( '' !== $name ? $name : __( 'Site title', 'wee-builder' ) ) . '</span>';
		}

		if ( true === $this->content( $node, 'linkHome' ) ) {
			$inner = '<a class="wee-site-logo__link" href="' . esc_url( (string) apply_filters( 'wee_builder_site_logo_url', home_url( '/' ) ) ) . '" rel="home">' . $inner . '</a>';
		}

		// wee-patch-1411: its own height replaces the theme's logo size and logo margin for this element only.
		$height = $this->content( $node, 'height' );
		$own_h  = is_numeric( $height ) && $height > 0 && $height <= 400 ? (int) $height : 0;
		$attrs  = $own_h ? ' class="wee-site-logo wee-site-logo--own" style="--wee-logo-h:' . $own_h . 'px"' : ' class="wee-site-logo"';

		return '<div' . $attrs . '>' . $inner . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'maxWidth', 'height' );
	}
}
