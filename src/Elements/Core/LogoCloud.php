<?php
/**
 * Logo Cloud element (wee-patch-457): a responsive grid of customer or partner logos, optionally grey until hovered. A row without an image shows its name as a text logo, so a layout can be built before the real logos arrive.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class LogoCloud extends WidgetBase {

	public function type(): string {
		return 'logo-cloud';
	}

	public function label(): string {
		return __( 'Logo Cloud', 'wee-builder' );
	}

	public function category(): string {
		return 'widgets';
	}

	public function icon(): string {
		return 'image';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array(  );
	}

	public function schema(): array {
		return array(
			$this->f_number( 'columns', __( 'Columns (desktop)', 'wee-builder' ), 6, 2, 8 ),
			$this->f_number( 'height', __( 'Logo height (px)', 'wee-builder' ), 32, 16, 120, 'px' ),
			$this->f_toggle( 'grayscale', __( 'Grey until hovered', 'wee-builder' ), true ),
			array( 'key' => 'items', 'label' => __( 'Logos', 'wee-builder' ), 'type' => 'repeater', 'min' => 1, 'max' => 24, 'title_key' => 'name', 'item_schema' => array( $this->f_text( 'name', __( 'Name', 'wee-builder' ), 'Brand' ), array( 'key' => 'image', 'label' => __( 'Logo image', 'wee-builder' ), 'type' => 'image', 'default' => array( 'id' => 0, 'url' => '', 'alt' => '' ) ), array( 'key' => 'link', 'label' => __( 'Link', 'wee-builder' ), 'type' => 'link', 'default' => array( 'url' => '', 'target' => '', 'rel' => '' ) ) ), 'default' => array( array( 'name' => 'Northwind', 'image' => array( 'id' => 0, 'url' => '', 'alt' => '' ), 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ) ), array( 'name' => 'Acme', 'image' => array( 'id' => 0, 'url' => '', 'alt' => '' ), 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ) ), array( 'name' => 'Globex', 'image' => array( 'id' => 0, 'url' => '', 'alt' => '' ), 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ) ), array( 'name' => 'Initech', 'image' => array( 'id' => 0, 'url' => '', 'alt' => '' ), 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ) ), array( 'name' => 'Umbrella', 'image' => array( 'id' => 0, 'url' => '', 'alt' => '' ), 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ) ), array( 'name' => 'Hooli', 'image' => array( 'id' => 0, 'url' => '', 'alt' => '' ), 'link' => array( 'url' => '', 'target' => '', 'rel' => '' ) ) ) ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$rows = $this->rows( $node, 'items', 24 );

		if ( array() === $rows ) {
			return '';
		}

		$cols   = $this->int( $node, 'columns', 6, 2, 8 );
		$height = $this->int( $node, 'height', 32, 16, 120 );
		$gray   = $this->flag( $node, 'grayscale' );
		$items  = '';

		foreach ( $rows as $row ) {
			$name  = $this->cell( $row, 'name' );
			$image = Markup::image( $row['image'] ?? null, 'medium', 'wee-logos__img' );
			$inner = '' !== $image ? $image : ( '' !== $name ? '<span class="wee-logos__name">' . esc_html( $name ) . '</span>' : '' );

			if ( '' === $inner ) {
				continue;
			}

			$attrs = Markup::link_attributes( $row['link'] ?? null );
			$label = '' !== $name ? ' aria-label="' . esc_attr( $name ) . '"' : '';
			$items .= '<li class="wee-logos__item">' . ( '' !== $attrs ? '<a class="wee-logos__link"' . $attrs . $label . '>' . $inner . '</a>' : '<span class="wee-logos__link"' . $label . '>' . $inner . '</span>' ) . '</li>';
		}

		if ( '' === $items ) {
			return '';
		}

		return '<ul class="wee-logos' . ( $gray ? ' wee-logos--gray' : '' ) . '" style="--wee-logos-cols:' . $cols . ';--wee-logos-h:' . $height . 'px">' . $items . '</ul>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'height', 'grayscale' );
	}
}
