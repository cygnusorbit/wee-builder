<?php
/**
 * Social Icons element: a list of links to social profiles.
 *
 * Items are a repeater (network, url, label). The network comes from a
 * fixed allow-list; the URL goes through Support\SafeUrl (an e-mail item
 * may hold a plain address: it becomes a mailto: link); the label is the
 * link's aria-label (default: the network name). Links in a new tab get
 * `rel="noopener noreferrer"`.
 *
 *     <ul class="wee-social-icons"><li class="wee-social-icons__item">
 *       <a class="wee-social-icons__link wee-social-icons__link--github" href="..." aria-label="GitHub">
 *         <svg aria-hidden="true" ...>...</svg></a></li>...</ul>
 *
 * Glyphs: e-mail reuses the Lucide `mail` shape of the icon set (ISC, see
 * LICENSE-lucide.txt); every other glyph is a simple original geometric
 * drawing (stroke style matching the icon set), not a brand logo.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class SocialIcons extends Element {

	/**
	 * Network => inner SVG geometry (24x24, stroked). Constant, trusted.
	 *
	 * @var array<string,string>
	 */
	public const GLYPHS = array(
		'facebook'  => '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M15.5 7.5H14a2.5 2.5 0 0 0-2.5 2.5v11"/><path d="M9 13h6"/>',
		'x'         => '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 8 8 8"/><path d="m16 8-8 8"/>',
		'instagram' => '<rect x="3" y="3" width="18" height="18" rx="6"/><circle cx="12" cy="12" r="3.5"/><path d="M17 7h.01"/>',
		'linkedin'  => '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v6"/><path d="M8 7.5h.01"/><path d="M12 17v-6"/><path d="M12 13.5a2.5 2.5 0 0 1 5 0V17"/>',
		'youtube'   => '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
		'tiktok'    => '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3a5 5 0 0 0 5 5"/>',
		'github'    => '<circle cx="12" cy="12" r="9"/><path d="m10 9-3 3 3 3"/><path d="m14 9 3 3-3 3"/>',
		'pinterest' => '<circle cx="12" cy="12" r="9"/><path d="m10.5 21 2-8.5"/><path d="M9.5 12.5a3 3 0 1 1 3 2.5"/>',
		'whatsapp'  => '<path d="M4 20l1.4-4.2A8 8 0 1 1 8.2 18.6z"/><path d="M9 9.5a5.5 5.5 0 0 0 5.5 5.5"/>',
		'telegram'  => '<path d="M21 4 3 11l6 2.2L11 20l3.2-4.1L18 19z"/><path d="m9 13.2 7.5-5.7"/>',
		'email'     => Icon::ICONS['mail'],
		'rss'       => '<path d="M5 19h.01"/><path d="M5 12a7 7 0 0 1 7 7"/><path d="M5 5a14 14 0 0 1 14 14"/>',
	);

	public function type(): string {
		return 'social-icons';
	}

	public function label(): string {
		return __( 'Social Icons', 'wee-builder' );
	}

	/**
	 * Network => translated name.
	 *
	 * @return array<string,string>
	 */
	public static function networks(): array {
		return array(
			'facebook'  => __( 'Facebook', 'wee-builder' ),
			'x'         => __( 'X', 'wee-builder' ),
			'instagram' => __( 'Instagram', 'wee-builder' ),
			'linkedin'  => __( 'LinkedIn', 'wee-builder' ),
			'youtube'   => __( 'YouTube', 'wee-builder' ),
			'tiktok'    => __( 'TikTok', 'wee-builder' ),
			'github'    => __( 'GitHub', 'wee-builder' ),
			'pinterest' => __( 'Pinterest', 'wee-builder' ),
			'whatsapp'  => __( 'WhatsApp', 'wee-builder' ),
			'telegram'  => __( 'Telegram', 'wee-builder' ),
			'email'     => __( 'E-mail', 'wee-builder' ),
			'rss'       => __( 'RSS', 'wee-builder' ),
		);
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Profiles', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
				),
				__( 'Links', 'wee-builder' ) => array(
					'newTab' => array( 1, __( 'New tab', 'wee-builder' ) ),
					'tooltip' => array( 1, '' ),
				),
				__( 'Icon', 'wee-builder' ) => array(
					'size' => array( 1, '' ),
					'fill' => array( 1, __( 'Fill the box', 'wee-builder' ) ),
				),
			),
			array(
				'fill' => __( 'Centred; the whole box is clickable.', 'wee-builder' ),
			),
			array(),
		);
	}

	protected function raw_schema(): array {
		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Profiles', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => 20,
				'title_key'   => 'network',
				'item_schema' => array(
					array(
						'key'     => 'network',
						'label'   => __( 'Network', 'wee-builder' ),
						'type'    => 'select',
						'options' => self::networks(),
						'default' => 'facebook',
					),
					array(
						'key'     => 'url',
						'label'   => __( 'Link', 'wee-builder' ),
						'type'    => 'url',
						'default' => '',
					),
					array(
						'key'     => 'label',
						'label'   => __( 'Accessible label', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
				),
				'default'     => array(
					array(
						'network' => 'facebook',
						'url'     => '',
						'label'   => '',
					),
					array(
						'network' => 'x',
						'url'     => '',
						'label'   => '',
					),
					array(
						'network' => 'instagram',
						'url'     => '',
						'label'   => '',
					),
				),
			),
			array(
				'key'     => 'size',
				'label'   => __( 'Icon size', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 12,
				'max'     => 96,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 24,
			),
			array(
				'key'     => 'fill',
				'label'   => __( 'Links fill the box (centred, whole area clickable)', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
			array(
				'key'     => 'newTab',
				'label'   => __( 'Open links in a new tab', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => true,
			),
			array(
				'key'     => 'tooltip',
				'label'   => __( 'Tooltip', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'none'   => __( 'None', 'wee-builder' ),
					'top'    => __( 'Top', 'wee-builder' ),
					'right'  => __( 'Right', 'wee-builder' ),
					'bottom' => __( 'Bottom', 'wee-builder' ),
					'left'   => __( 'Left', 'wee-builder' ),
				),
				'default' => 'none',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'color', 'align' );
	}

	public function computed_style( array $node ): array {
		$size = $this->content( $node, 'size' );

		$size = is_numeric( $size ) ? (int) round( (float) $size ) : 0; // wee-patch-467

		return $size >= 12 && $size <= 96 ? array( 'desktop' => array( 'fontSize' => $size . 'px' ) ) : array();
	}

	/**
	 * Safe, escaped href for an item ('' when none: the item has no link).
	 */
	private static function href( string $network, string $url ): string {
		$url = trim( $url );

		if ( 'email' === $network && '' !== $url && is_email( $url ) ) {
			$url = 'mailto:' . $url;
		}

		return SafeUrl::esc( $url );
	}

	public function render( array $node, string $children_html ): string {
		$items    = $this->content( $node, 'items' );
		$networks = self::networks();
		$new_tab  = true === $this->content( $node, 'newTab' );
		$html     = '';

		foreach ( is_array( $items ) ? $items : array() as $item ) {
			$network = is_array( $item ) && isset( $item['network'] ) && is_string( $item['network'] ) ? $item['network'] : '';

			if ( ! isset( self::GLYPHS[ $network ] ) ) {
				continue;
			}

			$label = isset( $item['label'] ) && is_string( $item['label'] ) && '' !== trim( $item['label'] ) ? trim( $item['label'] ) : $networks[ $network ];
			$href  = self::href( $network, isset( $item['url'] ) && is_string( $item['url'] ) ? $item['url'] : '' );
			$svg   = Icon::wrap_svg( self::GLYPHS[ $network ] );
			$class = 'wee-social-icons__link wee-social-icons__link--' . $network;

			if ( '' === $href ) {
				$link = '<span class="' . $class . '" role="img" aria-label="' . esc_attr( $label ) . '">' . $svg . '</span>';
			} else {
				$extra = $new_tab && ! str_starts_with( $href, 'mailto:' ) && ! str_starts_with( $href, 'tel:' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
				$link  = '<a class="' . $class . '" href="' . $href . '" aria-label="' . esc_attr( $label ) . '"' . $extra . '>' . $svg . '</a>';
			}

			$html .= '<li class="wee-social-icons__item">' . $link . '</li>';
		}

		$tip = $this->content( $node, 'tooltip' );
		$tip = is_string( $tip ) && in_array( $tip, array( 'top', 'right', 'bottom', 'left' ), true ) ? ' wee-social-icons--tip-' . $tip : '';

		$fill = true === $this->content( $node, 'fill' ) ? ' wee-social-icons--fill' : '';

		return '' === $html ? '' : '<ul class="wee-social-icons' . $tip . $fill . '">' . $html . '</ul>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'size', 'fill' );
	}
}
