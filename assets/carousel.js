/**
 * Wee-Builder carousel (patch 296): arrows, keyboard and optional autoplay for
 * [data-wee-carousel]. Scrolling itself is native (CSS scroll-snap), so swipe works everywhere.
 */
( function ( window, document ) {
	'use strict';

	var reduced = !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );

	function step( track ) {
		var item = track.querySelector( '.wee-carousel__item' );
		var gap = parseFloat( window.getComputedStyle( track ).columnGap ) || 0;
		return item ? item.getBoundingClientRect().width + gap : track.clientWidth;
	}

	function go( track, dir ) {
		var max = track.scrollWidth - track.clientWidth - 2;
		var rtl = window.getComputedStyle( track ).direction === 'rtl';
		var left = Math.abs( track.scrollLeft );
		var to;
		if ( dir > 0 ) {
			to = left >= max ? 0 : left + step( track );
		} else {
			to = left <= 2 ? max : left - step( track );
		}
		track.scrollTo( { left: rtl ? -to : to, behavior: reduced ? 'auto' : 'smooth' } );
	}

	function init( root ) {
		if ( root.getAttribute( 'data-wee-carousel-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-carousel-ready', '1' );
		var track = root.querySelector( '.wee-carousel__track' );
		if ( ! track ) {
			return;
		}
		var prev = root.querySelector( '.wee-carousel__nav--prev' );
		var next = root.querySelector( '.wee-carousel__nav--next' );
		if ( prev ) {
			prev.addEventListener( 'click', function () { go( track, -1 ); } );
		}
		if ( next ) {
			next.addEventListener( 'click', function () { go( track, 1 ); } );
		}
		track.addEventListener( 'keydown', function ( e ) {
			if ( e.key === 'ArrowRight' || e.key === 'ArrowLeft' ) {
				e.preventDefault();
				go( track, e.key === 'ArrowRight' ? 1 : -1 );
			}
		} );
		var ms = parseInt( root.getAttribute( 'data-autoplay' ), 10 );
		if ( ms > 0 && ! reduced ) {
			var paused = false;
			var pause = function () { paused = true; };
			var resume = function () { paused = false; };
			root.addEventListener( 'mouseenter', pause );
			root.addEventListener( 'mouseleave', resume );
			root.addEventListener( 'focusin', pause );
			root.addEventListener( 'focusout', resume );
			window.setInterval( function () {
				if ( ! paused && ! document.hidden ) {
					go( track, 1 );
				}
			}, ms );
		}
	}

	function boot() {
		var list = document.querySelectorAll( '[data-wee-carousel]' );
		for ( var i = 0; i < list.length; i++ ) {
			init( list[ i ] );
		}
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		boot();
	}
} )( window, document );
