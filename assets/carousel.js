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
		if ( ms > 0 && ! reduced && ! window.weeCanvasCore ) { // wee-patch-1300: no autoplay while editing.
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

	window.weeCarousel = { init: boot }; // wee-patch-1300: the editor canvas starts new markup.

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

/* wee-patch-814: .wee-slider rows (any container whose cards sit side by side). */
( function ( window, document ) {
	'use strict';
	function active( row ) {
		var kids = row.children, best = null, left = row.getBoundingClientRect().left;
		for ( var i = 0; i < kids.length; i++ ) {
			kids[ i ].classList.remove( 'is-slide-active' );
			if ( null === best && kids[ i ].getBoundingClientRect().left >= left - 8 ) {
				best = kids[ i ];
			}
		}
		if ( best ) { best.classList.add( 'is-slide-active' ); }
	}
	function step( row, dir ) {
		var k = row.children[ 0 ], gap = parseFloat( window.getComputedStyle( row ).columnGap ) || 0;
		var max = row.scrollWidth - row.clientWidth - 2, to = row.scrollLeft + dir * ( k.getBoundingClientRect().width + gap );
		if ( dir > 0 && row.scrollLeft >= max ) { to = 0; } else if ( dir < 0 && row.scrollLeft <= 2 ) { to = max; }
		row.scrollTo( { left: to, behavior: 'smooth' } );
	}
	function init( row ) {
		if ( row.getAttribute( 'data-wee-slider-ready' ) ) { return; }
		row.setAttribute( 'data-wee-slider-ready', '1' );
		row.setAttribute( 'tabindex', '0' );
		row.setAttribute( 'role', 'region' );
		row.setAttribute( 'aria-roledescription', 'carousel' );
		var tick = 0;
		row.addEventListener( 'scroll', function () { window.cancelAnimationFrame( tick ); tick = window.requestAnimationFrame( function () { active( row ); } ); }, { passive: true } );
		row.addEventListener( 'keydown', function ( e ) {
			if ( 'ArrowRight' === e.key || 'ArrowLeft' === e.key ) { e.preventDefault(); step( row, 'ArrowRight' === e.key ? 1 : -1 ); }
		} );
		var down = false, x0 = 0, s0 = 0, moved = false;
		row.addEventListener( 'pointerdown', function ( e ) {
			if ( 'mouse' !== e.pointerType || 0 !== e.button ) { return; }
			down = true; moved = false; x0 = e.clientX; s0 = row.scrollLeft;
		} );
		window.addEventListener( 'pointermove', function ( e ) {
			if ( ! down ) { return; }
			var dx = e.clientX - x0;
			if ( Math.abs( dx ) > 4 ) { moved = true; row.classList.add( 'is-dragging' ); }
			row.scrollLeft = s0 - dx;
		} );
		window.addEventListener( 'pointerup', function () {
			if ( ! down ) { return; }
			down = false; row.classList.remove( 'is-dragging' );
			if ( moved ) { var k = row.children[ 0 ], w = k.getBoundingClientRect().width + ( parseFloat( window.getComputedStyle( row ).columnGap ) || 0 ); row.scrollTo( { left: Math.round( row.scrollLeft / w ) * w, behavior: 'smooth' } ); }
		} );
		row.addEventListener( 'dragstart', function ( e ) { e.preventDefault(); } );
		active( row );
		window.addEventListener( 'resize', function () { active( row ); } );
	}
	window.weeSlider = { init: boot }; // wee-patch-1300
	function boot() { var l = document.querySelectorAll( '.wee-slider' ); for ( var i = 0; i < l.length; i++ ) { init( l[ i ] ); } }
	if ( 'loading' === document.readyState ) { document.addEventListener( 'DOMContentLoaded', boot ); } else { boot(); }
}( window, document ) );
