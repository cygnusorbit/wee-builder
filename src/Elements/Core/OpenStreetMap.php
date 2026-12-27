<?php
/**
 * OpenStreetMap element (Avada parity, patch 296): an interactive map (Leaflet, bundled with
 * Wee-Builder) with a marker and popup. Map style, high-DPI tiles and the Mapbox, Carto and
 * Stadia keys come from WeellooW Options > Builder Elements > OpenStreetMap.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class OpenStreetMap extends WidgetBase {

	public const STYLES = array(
		'osm-carto'                 => 'OSM Carto',
		'osm-fr'                    => 'OSM France',
		'osm-de'                    => 'OSM Deutschland',
		'stamen-toner'              => 'Stamen Toner',
		'stamen-terrain'            => 'Stamen Terrain',
		'stamen-watercolor'         => 'Stamen Watercolor',
		'topomap'                   => 'Topography',
		'carto-db'                  => 'Carto Light',
		'carto-dark'                => 'Carto Dark',
		'esri-world'                => 'Esri World Street',
		'esri-imagery'              => 'Esri Imagery',
		'esri-topo'                 => 'Esri Topo Map',
		'mb-streets-v12'            => 'Mapbox Streets',
		'mb-outdoors-v12'           => 'Mapbox Outdoors',
		'mb-light-v11'              => 'Mapbox Light',
		'mb-dark-v11'               => 'Mapbox Dark',
		'mb-satellite-streets-v12'  => 'Mapbox Satellite Streets',
	);

	public function type(): string {
		return 'openstreetmap';
	}

	public function label(): string {
		return __( 'OpenStreetMap', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Location', 'wee-builder' ) => array(
					'lat' => array( 2, '' ),
					'lng' => array( 2, '' ),
					'zoom' => array( 1, '' ),
					'mapStyle' => array( 1, '' ),
				),
				__( 'Marker', 'wee-builder' ) => array(
					'marker' => array( 1, __( 'Show marker', 'wee-builder' ) ),
					'popup' => array( 1, __( 'Popup text', 'wee-builder' ) ),
				),
				__( 'Behaviour', 'wee-builder' ) => array(
					'scrollZoom' => array( 1, __( 'Wheel zoom', 'wee-builder' ) ),
				),
				__( 'Size', 'wee-builder' ) => array(
					'height' => array( 1, '' ),
				),
			),
			array(),
			array(
				'mapStyle' => array( // wee-patch-1466: names that fit the list.
					'osm-de' => __( 'OSM German', 'wee-builder' ),
					'stamen-watercolor' => __( 'Watercolor', 'wee-builder' ),
					'esri-world' => __( 'Esri Streets', 'wee-builder' ),
					'mb-streets-v12' => __( 'MB Streets', 'wee-builder' ),
					'mb-outdoors-v12' => __( 'MB Outdoors', 'wee-builder' ),
					'mb-light-v11' => __( 'MB Light', 'wee-builder' ),
					'mb-dark-v11' => __( 'MB Dark', 'wee-builder' ),
					'mb-satellite-streets-v12' => __( 'MB Satellite', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		return array(
			$this->f_text( 'lat', __( 'Latitude', 'wee-builder' ), '13.7563' ),
			$this->f_text( 'lng', __( 'Longitude', 'wee-builder' ), '100.5018' ),
			$this->f_number( 'zoom', __( 'Zoom', 'wee-builder' ), 13, 1, 19 ),
			$this->f_number( 'height', __( 'Height', 'wee-builder' ), 400, 150, 1200, 'px' ),
			$this->f_select( 'mapStyle', __( 'Map style', 'wee-builder' ), self::STYLES, 'osm-carto' ),
			$this->f_toggle( 'marker', __( 'Show marker', 'wee-builder' ), true ),
			$this->f_area( 'popup', __( 'Marker popup text', 'wee-builder' ), '' ),
			$this->f_toggle( 'scrollZoom', __( 'Zoom with the mouse wheel', 'wee-builder' ), false ),
		);
	}

	public function scripts(): array {
		return array( Assets::OSM );
	}

	public function render( array $node, string $children_html ): string {
		$lat = (float) $this->string( $node, 'lat' );
		$lng = (float) $this->string( $node, 'lng' );

		if ( $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180 ) {
			return '';
		}

		$zoom = $this->int( $node, 'zoom', 13, 1, 19 );
		$link = 'https://www.openstreetmap.org/?mlat=' . $lat . '&mlon=' . $lng . '#map=' . $zoom . '/' . $lat . '/' . $lng;

		return '<div class="wee-osm" data-wee-osm data-lat="' . esc_attr( (string) $lat ) . '" data-lng="' . esc_attr( (string) $lng ) . '" data-zoom="' . $zoom . '" data-style="' . esc_attr( $this->pick( $node, 'mapStyle', array_keys( self::STYLES ) ) ) . '"'
			. ( $this->flag( $node, 'marker' ) ? ' data-marker="1"' : '' ) . ( $this->flag( $node, 'scrollZoom' ) ? ' data-scroll="1"' : '' )
			. ' data-popup="' . esc_attr( $this->string( $node, 'popup' ) ) . '" style="height:' . $this->int( $node, 'height', 400, 150, 1200 ) . 'px" role="region" aria-label="' . esc_attr__( 'Map', 'wee-builder' ) . '">'
			. '<a class="wee-osm__fallback" href="' . esc_url( $link ) . '" target="_blank" rel="noopener">' . esc_html__( 'View on OpenStreetMap', 'wee-builder' ) . '</a></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'height' );
	}
}
