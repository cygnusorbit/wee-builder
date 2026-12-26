/**
 * Wee-Builder OpenStreetMap (patch 296): loads the bundled Leaflet (assets/vendor/leaflet) once,
 * then draws every [data-wee-osm] map. Tile keys come from window.weeBuilderMapKeys
 * (WeellooW Options > Builder Elements > OpenStreetMap).
 */
( function ( window, document ) {
	'use strict';

	var me = document.currentScript;
	var base = me && me.src ? me.src.replace( /[^\/]*(\?.*)?$/, '' ) + 'vendor/leaflet/' : '';
	var keys = window.weeBuilderMapKeys || {};
	var OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
	var ESRI = 'Tiles &copy; Esri';

	function styleOf( id ) {
		var r = keys.retina && window.devicePixelRatio > 1 ? '@2x' : '';
		var esri = function ( name ) { return { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/' + name + '/MapServer/tile/{z}/{y}/{x}', attr: ESRI }; };
		var stadia = function ( name, ext ) { return { url: 'https://tiles.stadiamaps.com/tiles/' + name + '/{z}/{x}/{y}' + r + '.' + ext + ( keys.stadia ? '?api_key=' + encodeURIComponent( keys.stadia ) : '' ), attr: '&copy; Stadia Maps &copy; Stamen Design, ' + OSM }; };
		var carto = function ( name ) { return { url: 'https://{s}.basemaps.cartocdn.com/' + name + '/{z}/{x}/{y}' + r + '.png' + ( keys.carto ? '?api_key=' + encodeURIComponent( keys.carto ) : '' ), attr: OSM + ' &copy; CARTO' }; };
		if ( id.indexOf( 'mb-' ) === 0 ) {
			return { url: 'https://api.mapbox.com/styles/v1/mapbox/' + id.slice( 3 ) + '/tiles/{z}/{x}/{y}' + r + '?access_token=' + encodeURIComponent( keys.mapbox || '' ), attr: '&copy; Mapbox, ' + OSM, size: 512 };
		}
		switch ( id ) {
			case 'osm-fr': return { url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', attr: OSM };
			case 'osm-de': return { url: 'https://tile.openstreetmap.de/{z}/{x}/{y}.png', attr: OSM };
			case 'stamen-toner': return stadia( 'stamen_toner', 'png' );
			case 'stamen-terrain': return stadia( 'stamen_terrain', 'png' );
			case 'stamen-watercolor': return stadia( 'stamen_watercolor', 'jpg' );
			case 'topomap': return { url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', attr: OSM + ', SRTM | &copy; OpenTopoMap' };
			case 'carto-db': return carto( 'light_all' );
			case 'carto-dark': return carto( 'dark_all' );
			case 'esri-world': return esri( 'World_Street_Map' );
			case 'esri-imagery': return esri( 'World_Imagery' );
			case 'esri-topo': return esri( 'World_Topo_Map' );
			default: return { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: OSM };
		}
	}

	function draw( el ) {
		if ( el.getAttribute( 'data-wee-osm-ready' ) ) {
			return;
		}
		el.setAttribute( 'data-wee-osm-ready', '1' );
		var L = window.L;
		var lat = parseFloat( el.getAttribute( 'data-lat' ) );
		var lng = parseFloat( el.getAttribute( 'data-lng' ) );
		var zoom = parseInt( el.getAttribute( 'data-zoom' ), 10 ) || 13;
		el.innerHTML = '';
		var map = L.map( el, { scrollWheelZoom: !! el.getAttribute( 'data-scroll' ) } ).setView( [ lat, lng ], zoom );
		var s = styleOf( el.getAttribute( 'data-style' ) || 'osm-carto' );
		L.tileLayer( s.url, { attribution: s.attr, maxZoom: 19, tileSize: s.size || 256, zoomOffset: s.size === 512 ? -1 : 0 } ).addTo( map );
		if ( el.getAttribute( 'data-marker' ) ) {
			var pin = L.divIcon( { className: 'wee-osm__pin', html: '<span></span>', iconSize: [ 26, 26 ], iconAnchor: [ 13, 26 ], popupAnchor: [ 0, -24 ] } );
			var m = L.marker( [ lat, lng ], { icon: pin, keyboard: true, title: el.getAttribute( 'data-popup' ) || '' } ).addTo( map );
			var text = el.getAttribute( 'data-popup' );
			if ( text ) {
				var box = document.createElement( 'div' );
				box.textContent = text;
				box.style.whiteSpace = 'pre-line';
				m.bindPopup( box );
			}
		}
	}

	function boot() {
		var list = document.querySelectorAll( '[data-wee-osm]' );
		if ( ! list.length ) {
			return;
		}
		var run = function () {
			for ( var i = 0; i < list.length; i++ ) {
				draw( list[ i ] );
			}
		};
		if ( window.L && window.L.map ) {
			run();
			return;
		}
		if ( ! document.querySelector( 'link[data-wee-leaflet]' ) ) {
			var css = document.createElement( 'link' );
			css.rel = 'stylesheet';
			css.href = base + 'leaflet.css';
			css.setAttribute( 'data-wee-leaflet', '1' );
			document.head.appendChild( css );
		}
		var js = document.createElement( 'script' );
		js.src = base + 'leaflet.js';
		js.onload = run;
		document.head.appendChild( js );
	}

	window.weeOsm = { init: boot }; // wee-patch-1301

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		boot();
	}
} )( window, document );
