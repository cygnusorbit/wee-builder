<?php
/**
 * Accordion element: one <details>/<summary> per item, so it opens and
 * closes without JavaScript.
 *
 *     <div class="wee-accordion wee-accordion--icon-chevron" data-wee-accordion
 *       data-wee-accordion-single="1">
 *       <details class="wee-accordion__item" name="wee-acc-<id>" open>
 *         <summary class="wee-accordion__title"><span class="wee-accordion__label">One</span>
 *           <span class="wee-accordion__icon" aria-hidden="true"><svg ...></span></summary>
 *         <div class="wee-accordion__content">...</div>
 *       </details>
 *     </div>
 *
 * "Only one open" (a slide toggle) sets the `name` attribute (browsers with
 * exclusive <details> close the others themselves) and
 * data-wee-accordion-single for assets/accordion.js, which does the same in
 * browsers without it. The icon is a chevron, a plus or none.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class Accordion extends PanelItems {

	/**
	 * Icon choice => Icon::ICONS slug ('' = no icon).
	 *
	 * @var array<string,string>
	 */
	public const ICONS = array(
		'chevron' => 'chevron-down',
		'plus'    => 'plus',
		'none'    => '',
	);

	public function type(): string {
		return 'accordion';
	}

	public function label(): string {
		return __( 'Accordion', 'wee-builder' );
	}

	public function schema(): array {
		$panel = array(
			$this->items_field( __( 'Items', 'wee-builder' ), __( 'Item', 'wee-builder' ) ),
			array(
				'key'     => 'singleOpen',
				'label'   => __( 'One open at a time', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => true,
			),
			array(
				'key'     => 'firstOpen',
				'label'   => __( 'Open first item', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => true,
			),
			array(
				'key'     => 'icon',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'chevron' => __( 'Chevron', 'wee-builder' ),
					'plus'    => __( 'Plus', 'wee-builder' ),
					'none'    => __( 'None', 'wee-builder' ),
				),
				'default' => 'chevron',
			),
			array(
				'key'     => 'variant',
				'label'   => __( 'Style', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'lines' => __( 'Lines', 'wee-builder' ),
					'boxed' => __( 'Boxed', 'wee-builder' ),
				),
				'default' => 'lines',
			),
			array(
				'key'     => 'titleFont',
				'label'   => __( 'Title font', 'wee-builder' ),
				'type'    => 'font',
				'default' => '',
			),
			array(
				'key'     => 'openItem',
				'label'   => __( 'Open item no.', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 50,
				'step'    => 1,
				'default' => 0,
			),
			array(
				'key'     => 'rotate',
				'label'   => __( 'Rotate when open', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => true,
			),
			array(
				'key'     => 'faq',
				'label'   => __( 'FAQ schema', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
		);

		$help = array(
			'openItem' => __( '0 follows Open first item.', 'wee-builder' ),
			'faq' => __( 'Adds FAQ data for search engines.', 'wee-builder' ),
		);
		foreach ( $panel as $i => $field ) {
			if ( isset( $help[ $field['key'] ] ) ) {
				$panel[ $i ]['help'] = $help[ $field['key'] ];
			}
		}

		return self::panel_layout( // wee-patch-1461
			$panel,
			array(
				__( 'Items', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
				),
				__( 'Behaviour', 'wee-builder' ) => array(
					'singleOpen' => array( 1, '' ),
					'firstOpen' => array( 1, '' ),
					'openItem' => array( 1, '' ),
					'faq' => array( 1, '' ),
				),
				__( 'Design', 'wee-builder' ) => array(
					'variant' => array( 1, '' ),
					'titleFont' => array( 1, '' ),
				),
				__( 'Icon', 'wee-builder' ) => array(
					'icon' => array( 1, '' ),
					'rotate' => array( 1, '' ),
				),
			)
		);
	}

	public function scripts(): array {
		return array( Assets::ACCORDION );
	}

	public function render( array $node, string $children_html ): string {
		$items = $this->items( $node );

		if ( array() === $items ) {
			return '';
		}

		$icon   = $this->string( $node, 'icon' );
		$icon   = array_key_exists( $icon, self::ICONS ) ? $icon : 'chevron';
		$svg    = '' !== self::ICONS[ $icon ] ? '<span class="wee-accordion__icon" aria-hidden="true">' . Icon::svg( self::ICONS[ $icon ] ) . '</span>' : '';
		$single = true === $this->content( $node, 'singleOpen' );
		$first  = true === $this->content( $node, 'firstOpen' );
		$name   = $single ? ' name="' . esc_attr( 'wee-acc-' . ( isset( $node['id'] ) && is_string( $node['id'] ) ? $node['id'] : 'x' ) ) . '"' : '';
		$html   = '';
		$font   = $this->string( $node, 'titleFont' );
		$font   = ! in_array( $font, array( '', 'inherit', 'heading' ), true ) && 1 === preg_match( '/\A(?:var\(--[a-z0-9-]+\)|[A-Za-z0-9 ,_-]+)\z/', $font ) ? $font : '';
		$face   = '' !== $font ? ' style="font-family:' . esc_attr( $font ) . '"' : '';
		$load   = '' !== $font && 0 !== strpos( $font, 'var(' ) ? \WeeBuilder\Style\GoogleFonts::import( '.wee-accordion__title{font-family:' . $font . '}' ) : '';
		$open_n = $this->content( $node, 'openItem' );
		$open_n = is_int( $open_n ) && $open_n > 0 ? $open_n : 0;

		foreach ( $items as $i => $item ) {
			$html .= '<details class="wee-accordion__item"' . $name . ( ( $open_n > 0 ? $open_n - 1 === $i : $first && 0 === $i ) ? ' open' : '' ) . '>'
				. '<summary class="wee-accordion__title"' . $face . '><span class="wee-accordion__label">' . esc_html( $item['title'] ) . '</span>' . $svg . '</summary>'
				. '<div class="wee-accordion__content">' . $item['html'] . '</div>'
				. '</details>';
		}

		/* wee-patch-150 */
		$class = 'wee-accordion wee-accordion--icon-' . $icon . ( false === $this->content( $node, 'rotate' ) ? ' wee-accordion--no-rotate' : '' )
			. ( 'boxed' === $this->string( $node, 'variant' ) ? ' wee-accordion--boxed' : '' )
			. ( 'heading' === $this->string( $node, 'titleFont' ) ? ' wee-accordion--title-heading' : '' );
		$faq   = '';

		if ( true === $this->content( $node, 'faq' ) ) {
			$entities = array();

			foreach ( $items as $item ) {
				$entities[] = array(
					'@type'          => 'Question',
					'name'           => $item['title'],
					'acceptedAnswer' => array(
						'@type' => 'Answer',
						'text'  => trim( (string) preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( $item['html'] ), ENT_QUOTES, 'UTF-8' ) ) ),
					),
				);
			}

			$json = wp_json_encode(
				array(
					'@context'   => 'https://schema.org',
					'@type'      => 'FAQPage',
					'mainEntity' => $entities,
				),
				JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
			);
			$faq  = is_string( $json ) ? '<script type="application/ld+json">' . $json . '</script>' : '';
		}

		return '<div class="' . $class . '" data-wee-accordion' . ( $single ? ' data-wee-accordion-single="1"' : '' ) . '>' . $html . $faq . ( '' !== $load ? '<style>' . $load . '</style>' : '' ) . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'variant', 'titleFont', 'icon', 'rotate' );
	}
}
