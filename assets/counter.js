/**
 * Wee-Builder Counter element: counts each `.wee-counter__number` from
 * data-wee-counter-start to data-wee-counter-end over
 * data-wee-counter-duration ms when it scrolls into view.
 *
 * Enqueued only on pages that render a counter (src/Frontend.php). Plain
 * ES5, no dependencies. The HTML already shows the end value, so without
 * JavaScript, without IntersectionObserver or requestAnimationFrame, and
 * with prefers-reduced-motion the end value simply stays.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var SELECTOR = '.wee-counter__number[data-wee-counter-end]';

	function num( el, name, fallback ) {
		var v = parseInt( el.getAttribute( 'data-wee-counter-' + name ), 10 );
		return isFinite( v ) ? v : fallback;
	}

	function reducedMotion() {
		return !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	}

	// Ease-out cubic: fast start, gentle stop.
	function ease( t ) {
		var u = 1 - t;
		return 1 - u * u * u;
	}

	// 35018537135 -> "35,018,537,135" when data-wee-counter-sep is set.
	function fmt( el, n ) {
		var s = String( n );
		if ( el.getAttribute( 'data-wee-counter-sep' ) ) {
			s = s.replace( /\B(?=(\d{3})+(?!\d))/g, ',' );
		}
		return s;
	}

	// After the count-up, keep adding data-wee-counter-rate per second.
	function live( el, from ) {
		var rate = num( el, 'rate', 0 );
		var t0;
		if ( rate <= 0 ) {
			return;
		}
		t0 = Date.now();
		window.setInterval( function () {
			el.textContent = fmt( el, from + Math.floor( ( Date.now() - t0 ) * rate / 1000 ) );
		}, Math.max( 16, Math.min( 250, Math.round( 1000 / rate ) ) ) );
	}

	function animate( el ) {
		var start = num( el, 'start', 0 );
		var end = num( el, 'end', 0 );
		var duration = num( el, 'duration', 0 );
		var began = null;

		if ( el.getAttribute( 'data-wee-counter-done' ) ) {
			return;
		}
		el.setAttribute( 'data-wee-counter-done', '1' );

		if ( duration <= 0 || start === end ) {
			el.textContent = fmt( el, end );
			live( el, end );
			return;
		}

		function frame( now ) {
			var t;
			if ( began === null ) {
				began = now;
			}
			t = Math.min( 1, ( now - began ) / duration );
			el.textContent = fmt( el, Math.round( start + ( end - start ) * ease( t ) ) );
			if ( t < 1 ) {
				window.requestAnimationFrame( frame );
			} else {
				el.textContent = fmt( el, end );
				live( el, end );
			}
		}

		el.textContent = fmt( el, start );
		window.requestAnimationFrame( frame );
	}

	function init() {
		var list = document.querySelectorAll( SELECTOR );
		var observer;
		var i;

		if ( ! list.length || reducedMotion() || ! window.IntersectionObserver || ! window.requestAnimationFrame ) {
			return;
		}

		observer = new window.IntersectionObserver(
			function ( entries ) {
				var j;
				for ( j = 0; j < entries.length; j++ ) {
					if ( entries[ j ].isIntersecting ) {
						observer.unobserve( entries[ j ].target );
						animate( entries[ j ].target );
					}
				}
			},
			{ threshold: 0.3 }
		);

		for ( i = 0; i < list.length; i++ ) {
			observer.observe( list[ i ] );
		}
	}

	window.weeCounter = { init: init, animate: animate, ease: ease };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
} )( window, document );
