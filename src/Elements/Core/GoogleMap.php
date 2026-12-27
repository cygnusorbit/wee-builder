<?php
/**
 * Google Map element (Avada parity, patch 297): a Google map for an address, drawn by WeellooW
 * (JS, Embed or Static API from Options > Builder Elements > Google Map; the API key and map
 * look from Options > Contact Template; privacy consent from Options > Privacy).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class GoogleMap extends WidgetBase {

	public function type(): string {
		return 'google-map';
	}

	public function label(): string {
		return __( 'Google Map', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_area( 'address', __( 'Address (one per line for several markers)', 'wee-builder' ), 'Bangkok, Thailand' ),
			$this->f_number( 'zoom', __( 'Zoom', 'wee-builder' ), 14, 1, 21 ),
			$this->f_number( 'height', __( 'Height', 'wee-builder' ), 400, 150, 1200, 'px' ),
			$this->f_select(
				'mapType',
				__( 'Map type', 'wee-builder' ),
				array(
					'roadmap'   => __( 'Roadmap', 'wee-builder' ),
					'satellite' => __( 'Satellite', 'wee-builder' ),
					'hybrid'    => __( 'Hybrid', 'wee-builder' ),
					'terrain'   => __( 'Terrain', 'wee-builder' ),
				),
				'roadmap'
			),
			$this->f_select(
				'api',
				__( 'Google API type', 'wee-builder' ),
				array(
					'js'     => __( 'JS API', 'wee-builder' ),
					'embed'  => __( 'Embed API', 'wee-builder' ),
					'static' => __( 'Static API', 'wee-builder' ),
				),
				'js'
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$address = trim( $this->string( $node, 'address' ) );

		if ( '' === $address ) {
			return '';
		}

		/**
		 * Map markup for the Google Map element (WeellooW draws it).
		 *
		 * @param string              $html Empty.
		 * @param array<string,mixed> $args address, zoom, type, api.
		 */
		$map = (string) apply_filters(
			'wee_builder_google_map',
			'',
			array(
				'address' => $address,
				'zoom'    => $this->int( $node, 'zoom', 14, 1, 21 ),
				'type'    => $this->pick( $node, 'mapType', array( 'roadmap', 'satellite', 'hybrid', 'terrain' ) ),
				'api'     => $this->pick( $node, 'api', array( 'js', 'embed', 'static' ) ),
			)
		);

		if ( '' === $map ) {
			$first = trim( (string) strtok( $address, "\n" ) );
			$map   = '<iframe src="' . esc_url( 'https://maps.google.com/maps?q=' . rawurlencode( $first ) . '&z=' . $this->int( $node, 'zoom', 14, 1, 21 ) . '&output=embed' ) . '" title="' . esc_attr__( 'Map', 'wee-builder' ) . '" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>';
		}

		return '<div class="wee-google-map" style="height:' . $this->int( $node, 'height', 400, 150, 1200 ) . 'px">' . $map . '</div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'height' );
	}
}
