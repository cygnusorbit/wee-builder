<?php
/**
 * FAQ element (Avada parity, patch 294): questions and answers with category filters,
 * opened as toggles or accordions, with FAQPage structured data. Filters, toggle type, picture,
 * item and icon styles come from WeellooW Options > Builder Elements > FAQ.
 *
 * Filters work without JavaScript (radio buttons + CSS); accordions use <details name>.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\RichText;

defined( 'ABSPATH' ) || exit;

final class Faq extends WidgetBase {

	public function type(): string {
		return 'faq';
	}

	public function label(): string {
		return __( 'FAQ', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Questions', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
				),
				__( 'Behaviour', 'wee-builder' ) => array(
					'filters' => array( 1, '' ),
					'singleOpen' => array( 1, __( 'One open only', 'wee-builder' ) ),
					'showImage' => array( 1, __( 'Pictures', 'wee-builder' ) ),
					'schema' => array( 1, __( 'FAQ schema', 'wee-builder' ) ),
				),
			),
			array(
				'schema' => __( 'Structured data for search engines.', 'wee-builder' ),
			),
			array(
				'filters' => array(
					'yes' => __( 'Show', 'wee-builder' ),
					'yes_without_all' => __( 'No "All"', 'wee-builder' ),
					'no' => __( 'Hide', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Questions', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => 60,
				'title_key'   => 'question',
				'item_schema' => array(
					array(
						'key'     => 'question',
						'label'   => __( 'Question', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
					array(
						'key'     => 'answer',
						'label'   => __( 'Answer', 'wee-builder' ),
						'type'    => 'richtext',
						'default' => '',
					),
					array(
						'key'     => 'category',
						'label'   => __( 'Category (for the filters)', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
					array(
						'key'     => 'image',
						'label'   => __( 'Picture', 'wee-builder' ),
						'type'    => 'image',
						'default' => array(
							'id'  => 0,
							'url' => '',
							'alt' => '',
						),
					),
				),
				'default'     => array(
					array(
						'question' => __( 'What is included?', 'wee-builder' ),
						'answer'   => __( 'Everything you need to get started.', 'wee-builder' ),
						'category' => __( 'General', 'wee-builder' ),
					),
					array(
						'question' => __( 'Can I change plans later?', 'wee-builder' ),
						'answer'   => __( 'Yes, at any time.', 'wee-builder' ),
						'category' => __( 'Billing', 'wee-builder' ),
					),
				),
			),
			$this->f_select(
				'filters',
				__( 'Filters', 'wee-builder' ),
				array(
					'yes'             => __( 'Show', 'wee-builder' ),
					'yes_without_all' => __( 'Show without "All"', 'wee-builder' ),
					'no'              => __( 'Hide', 'wee-builder' ),
				),
				'yes'
			),
			$this->f_toggle( 'singleOpen', __( 'Only one open at a time', 'wee-builder' ), true ),
			$this->f_toggle( 'showImage', __( 'Show pictures', 'wee-builder' ), false ),
			$this->f_toggle( 'schema', __( 'Add FAQ structured data (search engines)', 'wee-builder' ), true ),
		);
	}

	public function scripts(): array {
		return array( Assets::ACCORDION ); // wee-patch-796: slide open/close.
	}

	public function render( array $node, string $children_html ): string {
		$items = array();
		$cats  = array();

		foreach ( $this->rows( $node, 'items', 60 ) as $row ) {
			$q = trim( $this->cell( $row, 'question' ) );

			if ( '' === $q ) {
				continue;
			}

			$cat  = trim( $this->cell( $row, 'category' ) );
			$slug = '' !== $cat ? sanitize_title( $cat ) : '';

			if ( '' !== $slug ) {
				$cats[ $slug ] = $cat;
			}

			$img = isset( $row['image'] ) && is_array( $row['image'] ) ? $this->image_of( array( 'content' => array( 'i' => $row['image'] ) ), 'i', 'medium_large' ) : array( '', '' );

			$items[] = array( $q, RichText::kses( $this->cell( $row, 'answer' ) ), $slug, $img );
		}

		if ( array() === $items ) {
			return '';
		}

		$id      = 'wee-faq-' . $this->node_id( $node );
		$filters = $this->pick( $node, 'filters', array( 'yes', 'yes_without_all', 'no' ) );
		$single  = $this->flag( $node, 'singleOpen' );
		$show    = $this->flag( $node, 'showImage' );
		$radios  = '';
		$labels  = '';
		$css     = '';

		if ( 'no' !== $filters && count( $cats ) > 0 ) {
			$first = true;

			if ( 'yes' === $filters ) {
				$radios .= '<input class="wee-faq__radio" type="radio" name="' . $id . '-f" id="' . $id . '-all" checked>';
				$labels .= '<label class="wee-faq__filter" for="' . $id . '-all">' . esc_html__( 'All', 'wee-builder' ) . '</label>';
				$css    .= '#' . $id . '-all:checked~.wee-faq__filters [for="' . $id . '-all"]';
				$first   = false;
			}

			foreach ( $cats as $slug => $name ) {
				$rid     = $id . '-c-' . $slug;
				$radios .= '<input class="wee-faq__radio" type="radio" name="' . $id . '-f" id="' . esc_attr( $rid ) . '"' . ( $first ? ' checked' : '' ) . '>';
				$labels .= '<label class="wee-faq__filter" for="' . esc_attr( $rid ) . '">' . esc_html( $name ) . '</label>';
				$css    .= ( '' !== $css ? ',' : '' ) . '#' . $rid . ':checked~.wee-faq__filters [for="' . $rid . '"]';
				$first   = false;
			}

			$css = $css . '{background:var(--wee-faq-filter-active,var(--wee-accent,#2563eb));border-color:var(--wee-faq-filter-active,var(--wee-accent,#2563eb));color:#fff}';

			foreach ( array_keys( $cats ) as $slug ) {
				$css .= '#' . $id . '-c-' . $slug . ':checked~.wee-faq__items .wee-faq__item:not([data-cat="' . $slug . '"]){display:none}';
			}
		}

		$html = '';
		$ld   = array();

		foreach ( $items as $item ) {
			list( $q, $a, $slug, $img ) = $item;

			$html .= '<details class="wee-faq__item" data-cat="' . esc_attr( $slug ) . '"' . ( $single ? ' name="' . $id . '-acc"' : '' ) . '>'
				. '<summary class="wee-faq__title"><span class="wee-faq__icon" aria-hidden="true"></span><span class="wee-faq__label">' . esc_html( $q ) . '</span></summary>'
				. '<div class="wee-faq__content">' . ( $show && '' !== $img[0] ? '<img class="wee-faq__img" src="' . $img[0] . '" alt="' . esc_attr( $img[1] ) . '" loading="lazy" decoding="async">' : '' ) . $a . '</div></details>';
			$ld[]  = array(
				'@type'          => 'Question',
				'name'           => $q,
				'acceptedAnswer' => array(
					'@type' => 'Answer',
					'text'  => wp_strip_all_tags( $a ),
				),
			);
		}

		return '<div class="wee-faq" id="' . esc_attr( $id ) . '">' . $radios
			. ( '' !== $labels ? '<div class="wee-faq__filters">' . $labels . '</div>' : '' )
			. '<div class="wee-faq__items">' . $html . '</div>'
			. ( '' !== $css ? '<style>' . $css . '</style>' : '' )
			. ( $this->flag( $node, 'schema' ) ? '<script type="application/ld+json">' . wp_json_encode( array( '@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => $ld ), JSON_UNESCAPED_SLASHES | JSON_HEX_TAG ) . '</script>' : '' )
			. '</div>';
	}
}
