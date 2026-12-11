/**
 * Wee-Builder portfolio (patch 297): "Load More Posts" and infinite scroll. The button is a
 * normal link to the next page (works without JavaScript); with JavaScript the next page's
 * items are added to the grid instead.
 */
( function ( window, document ) {
	'use strict';

	function more( btn ) {
		if ( btn.getAttribute( 'aria-busy' ) === 'true' ) {
			return;
		}
		var root = btn.closest( '.wee-portfolio' );
		var grid = root && root.querySelector( '.wee-portfolio__grid' );
		if ( ! grid || ! window.fetch || ! window.DOMParser ) {
			window.location.href = btn.href;
			return;
		}
		btn.setAttribute( 'aria-busy', 'true' );
		window.fetch( btn.href, { credentials: 'same-origin' } )
			.then( function ( r ) { return r.text(); } )
			.then( function ( html ) {
				var doc = new window.DOMParser().parseFromString( html, 'text/html' );
				var next = doc.getElementById( root.id );
				if ( ! next ) {
					btn.remove();
					return;
				}
				var items = next.querySelectorAll( '.wee-portfolio__item' );
				for ( var i = 0; i < items.length; i++ ) {
					grid.appendChild( document.importNode( items[ i ], true ) );
				}
				var nb = next.querySelector( '.wee-portfolio__more' );
				if ( nb ) {
					btn.href = nb.href;
					btn.removeAttribute( 'aria-busy' );
					btn.dispatchEvent( new window.Event( 'wee-pf-loaded' ) );
				} else {
					btn.remove();
				}
			} )
			.catch( function () {
				window.location.href = btn.href;
			} );
	}

	function boot() {
		var list = document.querySelectorAll( '[data-wee-pf-more]' );
		for ( var i = 0; i < list.length; i++ ) {
			( function ( btn ) {
				btn.addEventListener( 'click', function ( e ) {
					e.preventDefault();
					more( btn );
				} );
				if ( btn.getAttribute( 'data-wee-pf-more' ) === 'infinite_scroll' && 'IntersectionObserver' in window ) {
					var io = new window.IntersectionObserver( function ( entries ) {
						if ( entries[ 0 ].isIntersecting && btn.isConnected ) {
							more( btn );
						}
						if ( ! btn.isConnected ) {
							io.disconnect();
						}
					}, { rootMargin: '0px 0px 300px 0px' } );
					io.observe( btn );
					btn.addEventListener( 'wee-pf-loaded', function () {
						io.unobserve( btn );
						io.observe( btn );
					} );
				}
			} )( list[ i ] );
		}
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		boot();
	}
} )( window, document );
