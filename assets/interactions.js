/**
 * Wee-Builder interactions: plays `data-wee-ix` (a JSON list written by
 * src/Model/Interactions.php) with the Web Animations API. Triggers: load,
 * view (scroll into view), scroll (while scrolling), hover, click. Effects:
 * fade, slide, scale, custom. Skipped (content just shows) with reduced motion
 * or without Element.animate, on devices the interaction is not set for, and
 * in the editor canvas (elements with data-wee-id), where the editor calls
 * weeIx.preview(). Plain ES5, no dependencies.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var EASE = {
		easeIn: 'cubic-bezier(.42,0,1,1)',
		easeInOut: 'cubic-bezier(.42,0,.58,1)',
		easeOut: 'cubic-bezier(0,0,.58,1)',
		backIn: 'cubic-bezier(.6,-.28,.735,.045)',
		backInOut: 'cubic-bezier(.68,-.55,.265,1.55)',
		backOut: 'cubic-bezier(.175,.885,.32,1.275)',
		linear: 'linear'
	};
	var ORIGIN = { top: '50% 0', bottom: '50% 100%', left: '0 50%', right: '100% 50%' };
	var FADE_SHIFT = '24px';

	function reduced() {
		return !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	}

	/** Same breakpoints as the stylesheet compiler: mobile <=767, tablet 768-1024, desktop >=1025. */
	function device() {
		var w = window.innerWidth || 1200;
		return w <= 767 ? 'mobile' : ( w <= 1024 ? 'tablet' : 'desktop' );
	}

	function shift( dir, amount ) {
		if ( dir === 'top' ) { return 'translate3d(0,-' + amount + ',0)'; }
		if ( dir === 'bottom' ) { return 'translate3d(0,' + amount + ',0)'; }
		if ( dir === 'left' ) { return 'translate3d(-' + amount + ',0,0)'; }
		if ( dir === 'right' ) { return 'translate3d(' + amount + ',0,0)'; }
		return '';
	}

	function n( v, d ) {
		return typeof v === 'number' ? v : d;
	}

	/** transform + opacity of one side of a custom effect (missing values = no change). */
	function customFrame( c ) {
		c = c || {};
		var t = 'translate3d(' + n( c.moveX, 0 ) + 'px,' + n( c.moveY, 0 ) + 'px,' + n( c.moveZ, 0 ) + 'px)' +
			' rotateX(' + n( c.rotateX, 0 ) + 'deg) rotateY(' + n( c.rotateY, 0 ) + 'deg) rotateZ(' + n( c.rotateZ, 0 ) + 'deg)' +
			' skew(' + n( c.skewX, 0 ) + 'deg,' + n( c.skewY, 0 ) + 'deg)' +
			' scale(' + n( c.scaleX, 1 ) + ',' + n( c.scaleY, 1 ) + ')';
		return { opacity: String( n( c.opacity, 100 ) / 100 ), transform: t };
	}

	/** The two keyframes ( from, to ) of an interaction. */
	function frames( ix ) {
		var rest = { opacity: '1', transform: 'none' };
		var off;
		if ( ix.effect === 'custom' ) {
			var c = ix.custom || {};
			return [ customFrame( c.from ), customFrame( c.to ) ];
		}
		if ( ix.effect === 'slide' ) {
			off = { opacity: '1', transform: shift( ix.direction || 'bottom', '100%' ) };
		} else if ( ix.effect === 'scale' ) {
			off = { opacity: '0', transform: 'scale(.5)' };
			if ( ix.direction && ORIGIN[ ix.direction ] ) {
				off.transformOrigin = ORIGIN[ ix.direction ];
				rest.transformOrigin = ORIGIN[ ix.direction ];
			}
		} else {
			off = { opacity: '0', transform: ix.direction ? shift( ix.direction, FADE_SHIFT ) : 'none' };
		}
		return ix.type === 'out' ? [ rest, off ] : [ off, rest ];
	}

	function options( ix ) {
		var iterations = ix.repeat === 'loop' ? Infinity : ( ix.repeat === 'times' ? ( ix.times || 1 ) : 1 );
		return {
			duration: typeof ix.duration === 'number' ? ix.duration : 600,
			delay: typeof ix.delay === 'number' ? ix.delay : 0,
			easing: EASE[ ix.easing ] || EASE.easeIn,
			iterations: iterations,
			fill: 'both'
		};
	}

	function parse( el ) {
		try {
			var list = JSON.parse( el.getAttribute( 'data-wee-ix' ) || '[]' );
			return Array.isArray( list ) ? list : [];
		} catch ( e ) {
			return [];
		}
	}

	/* --- triggers --- */
	function onView( el, ix ) {
		var anim = el.animate( frames( ix ), options( ix ) );
		anim.pause();
		anim.currentTime = 0;
		if ( ! ( 'IntersectionObserver' in window ) ) {
			anim.play();
			return;
		}
		var io = new window.IntersectionObserver( function ( entries ) {
			entries.forEach( function ( entry ) {
				if ( entry.isIntersecting ) {
					anim.currentTime = 0;
					anim.play();
					if ( ! ix.replay ) {
						io.unobserve( el );
					}
				} else if ( ix.replay ) {
					anim.pause();
					anim.currentTime = 0;
				}
			} );
		}, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' } );
		io.observe( el );
	}

	function onScroll( el, ix ) {
		var kf = frames( ix );
		var anim = el.animate( kf, { duration: 1000, easing: EASE[ ix.easing ] || EASE.easeIn, fill: 'both' } );
		anim.pause();
		var start = typeof ix.start === 'number' ? ix.start : 85;
		var end = typeof ix.end === 'number' ? ix.end : 15;
		var ticking = false;
		function update() {
			ticking = false;
			var vh = window.innerHeight || 1;
			var r = el.getBoundingClientRect();
			var from = vh * start / 100;
			var to = vh * end / 100;
			var top = r.top;
			if ( ix.relative === 'page' ) {
				var doc = Math.max( document.documentElement.scrollHeight - vh, 1 );
				var pos = ( window.pageYOffset || 0 ) / doc;
				var p0 = start / 100;
				var p1 = end / 100;
				var p = p0 === p1 ? 1 : ( pos - p0 ) / ( p1 - p0 );
				anim.currentTime = Math.max( 0, Math.min( 1, p ) ) * 1000;
				return;
			}
			var progress = from === to ? 1 : ( from - top ) / ( from - to );
			anim.currentTime = Math.max( 0, Math.min( 1, progress ) ) * 1000;
		}
		function request() {
			if ( ! ticking ) {
				ticking = true;
				window.requestAnimationFrame( update );
			}
		}
		window.addEventListener( 'scroll', request, { passive: true } );
		window.addEventListener( 'resize', request );
		update();
	}

	function onPointer( el, ix, type ) {
		var running = null;
		function play( reverse ) {
			if ( running ) {
				running.cancel();
			}
			var o = options( ix );
			o.fill = 'forwards';
			running = el.animate( frames( ix ), o );
			if ( reverse ) {
				running.reverse();
			}
		}
		if ( type === 'hover' ) {
			el.addEventListener( 'mouseenter', function () { play( false ); } );
			el.addEventListener( 'mouseleave', function () {
				if ( ! running ) {
					return;
				}
				/* Ease from wherever it is now back to the element's own state (a fresh
				   animation: reversing a finished one starts late in some browsers). */
				var cs = window.getComputedStyle( el );
				var from = { opacity: cs.opacity, transform: cs.transform };
				running.cancel();
				var o = options( ix );
				o.fill = 'none';
				o.delay = 0;
				o.iterations = 1;
				running = el.animate( [ from, { opacity: '1', transform: 'none' } ], o );
				var back = running;
				back.onfinish = function () { if ( running === back ) { running = null; } };
			} );
		} else {
			el.addEventListener( 'click', function () { play( false ); } );
		}
	}

	function setup( el, ix ) {
		if ( ix.devices && ix.devices.indexOf( device() ) < 0 ) {
			return;
		}
		if ( ix.trigger === 'view' ) {
			onView( el, ix );
		} else if ( ix.trigger === 'scroll' ) {
			onScroll( el, ix );
		} else if ( ix.trigger === 'hover' || ix.trigger === 'click' ) {
			onPointer( el, ix, ix.trigger );
		} else {
			el.animate( frames( ix ), options( ix ) );
		}
	}

	function init( root ) {
		if ( reduced() || typeof Element === 'undefined' || ! Element.prototype.animate ) {
			return;
		}
		var list = ( root || document ).querySelectorAll( '[data-wee-ix]:not([data-wee-id])' );
		for ( var i = 0; i < list.length; i++ ) {
			var el = list[ i ];
			if ( el.getAttribute( 'data-wee-ix-ready' ) ) {
				continue;
			}
			el.setAttribute( 'data-wee-ix-ready', '1' );
			var items = parse( el );
			for ( var j = 0; j < items.length; j++ ) {
				setup( el, items[ j ] );
			}
		}
	}

	/** Editor preview: play one interaction once on an element, whatever its trigger or device. */
	function preview( el, ix ) {
		if ( ! el || typeof el.animate !== 'function' ) {
			return null;
		}
		var o = options( ix );
		o.fill = 'none';
		if ( ix.trigger === 'scroll' ) {
			o.duration = 1000;
			o.delay = 0;
			o.iterations = 1;
		}
		return el.animate( frames( ix ), o );
	}

	var api = { init: init, preview: preview, frames: frames, options: options, device: device };
	window.weeIx = api;

	if ( typeof module !== 'undefined' && module.exports ) {
		module.exports = api;
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () { init(); } );
	} else {
		init();
	}
}( window, document ) );
