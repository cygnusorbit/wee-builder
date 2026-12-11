/**
 * Wee-Builder motion: scroll entrance animations (+ stagger and text reveal),
 * parallax, hover tilt, the scroll progress bar and the custom cursor.
 * Plain ES5, no dependencies, no GSAP. Everything is skipped (content simply
 * shows) when the visitor prefers reduced motion or the browser lacks
 * IntersectionObserver.
 *
 * Markup contract (written by src/Model/NodeFeatures.php):
 *   data-wee-anim="fade-up" data-wee-delay="200" data-wee-dur="700"
 *   data-wee-stagger="80" data-wee-repeat="1" data-wee-parallax="20"
 *   data-wee-reveal="words|chars"  class="wee-hover-tilt"
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var reduced = !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	var canObserve = 'IntersectionObserver' in window;
	// wee-patch-292: WeellooW Options > Builder Elements > Animations.
	var weeCfg = window.weeBuilderMotion || {};
	if ( 'off' === weeCfg.status || ( 'desktop' === weeCfg.status && window.matchMedia && window.matchMedia( '(max-width: 767px)' ).matches ) ) {
		reduced = true;
	}
	var weeIo = 'top-mid-of-view' === weeCfg.offset ? { threshold: 0, rootMargin: '0px 0px -50% 0px' } : ( 'bottom-in-view' === weeCfg.offset ? { threshold: 1, rootMargin: '0px' } : { threshold: 0.15, rootMargin: '0px 0px -5% 0px' } );

	function each( selector, fn, root ) {
		var list = ( root || document ).querySelectorAll( selector );
		for ( var i = 0; i < list.length; i++ ) {
			fn( list[ i ] );
		}
	}

	function num( el, name, fallback ) {
		var v = parseInt( el.getAttribute( 'data-wee-' + name ), 10 );
		return isFinite( v ) ? v : fallback;
	}

	function show( el ) {
		el.classList.add( 'is-in' );
	}

	/* --- text reveal: wrap each word / character in a masked span --- */
	function splitText( el ) {
		if ( el.getAttribute( 'data-wee-split' ) || el.children.length > 0 ) {
			return;
		}
		var text = el.textContent;
		if ( ! text || ! text.replace( /\s+/g, '' ) ) {
			return;
		}
		var mode = el.getAttribute( 'data-wee-reveal' ) === 'chars' ? 'chars' : 'words';
		var parts = mode === 'chars' ? text.split( '' ) : text.split( /(\s+)/ );
		var html = '';
		var n = 0;
		for ( var i = 0; i < parts.length; i++ ) {
			var p = parts[ i ];
			if ( /^\s+$/.test( p ) ) {
				html += ' ';
				continue;
			}
			html += '<span class="wee-w" aria-hidden="true"><span style="--i:' + n + '">' + p.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ) + '</span></span>';
			n++;
		}
		el.setAttribute( 'aria-label', text );
		el.setAttribute( 'data-wee-split', '1' );
		el.innerHTML = html;
	}

	/* --- entrance animations --- */
	function prepare( el ) {
		var delay = num( el, 'delay', 0 );
		var dur = num( el, 'dur', 700 );
		el.style.setProperty( '--wee-delay', delay + 'ms' );
		el.style.setProperty( '--wee-dur', dur + 'ms' );
		var stagger = num( el, 'stagger', 0 );
		if ( stagger > 0 ) {
			for ( var i = 0; i < el.children.length; i++ ) {
				el.children[ i ].style.setProperty( '--wee-delay', delay + i * stagger + 'ms' );
				el.children[ i ].classList.add( 'wee-stagger-child' );
			}
		}
	}

	function initReveal( root ) {
		var targets = [];
		each( '[data-wee-anim],[data-wee-reveal]', function ( el ) {
			if ( el.getAttribute( 'data-wee-motion-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-motion-ready', '1' );
			if ( el.getAttribute( 'data-wee-reveal' ) && ! reduced ) {
				splitText( el );
			}
			prepare( el );
			targets.push( el );
		}, root );

		if ( reduced || ! canObserve ) {
			targets.forEach( show );
			return;
		}

		var io = new window.IntersectionObserver( function ( entries ) {
			entries.forEach( function ( entry ) {
				var el = entry.target;
				if ( entry.isIntersecting ) {
					show( el );
					if ( ! el.getAttribute( 'data-wee-repeat' ) ) {
						io.unobserve( el );
					}
				} else if ( el.getAttribute( 'data-wee-repeat' ) ) {
					el.classList.remove( 'is-in' );
				}
			} );
		}, weeIo );

		targets.forEach( function ( el ) {
			io.observe( el );
		} );
	}

	/* --- parallax: vertical offset from the element's distance to the viewport centre --- */
	var parallaxEls = [];
	var ticking = false;

	function updateParallax() {
		ticking = false;
		var vh = window.innerHeight || 1;
		for ( var i = 0; i < parallaxEls.length; i++ ) {
			var el = parallaxEls[ i ];
			var r = el.getBoundingClientRect();
			if ( r.bottom < -200 || r.top > vh + 200 ) {
				continue;
			}
			var offset = ( r.top + r.height / 2 - vh / 2 ) / vh;
			el.style.setProperty( '--wee-py', ( -offset * num( el, 'parallax', 0 ) * 2 ).toFixed( 1 ) + 'px' );
		}
	}

	function onScroll() {
		if ( ! ticking ) {
			ticking = true;
			window.requestAnimationFrame( updateParallax );
		}
	}

	function initParallax( root ) {
		if ( reduced ) {
			return;
		}
		each( '[data-wee-parallax]', function ( el ) {
			if ( el.getAttribute( 'data-wee-px-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-px-ready', '1' );
			parallaxEls.push( el );
		}, root );
		if ( parallaxEls.length ) {
			window.addEventListener( 'scroll', onScroll, { passive: true } );
			window.addEventListener( 'resize', onScroll );
			updateParallax();
		}
	}

	/* --- hover tilt --- */
	function initTilt( root ) {
		if ( reduced ) {
			return;
		}
		each( '.wee-hover-tilt', function ( el ) {
			if ( el.getAttribute( 'data-wee-tilt-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-tilt-ready', '1' );
			el.addEventListener( 'pointermove', function ( e ) {
				if ( e.pointerType === 'touch' ) {
					return;
				}
				var r = el.getBoundingClientRect();
				var x = ( e.clientX - r.left ) / r.width - 0.5;
				var y = ( e.clientY - r.top ) / r.height - 0.5;
				el.style.transform = 'perspective(800px) rotateX(' + ( -y * 8 ).toFixed( 2 ) + 'deg) rotateY(' + ( x * 8 ).toFixed( 2 ) + 'deg)';
			} );
			el.addEventListener( 'pointerleave', function () {
				el.style.transform = '';
			} );
		}, root );
	}

	/* --- scroll progress bar --- */
	function initProgress( root ) {
		each( '[data-wee-scroll-progress]', function ( bar ) {
			if ( bar.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			bar.setAttribute( 'data-wee-ready', '1' );
			var fill = bar.querySelector( '.wee-scroll-progress__fill' );
			function update() {
				var h = document.documentElement;
				var max = h.scrollHeight - h.clientHeight;
				var p = max > 0 ? Math.min( 1, Math.max( 0, ( window.pageYOffset || h.scrollTop ) / max ) ) : 0;
				if ( fill ) {
					fill.style.transform = 'scaleX(' + p.toFixed( 4 ) + ')';
				}
				bar.setAttribute( 'aria-valuenow', String( Math.round( p * 100 ) ) );
			}
			window.addEventListener( 'scroll', update, { passive: true } );
			window.addEventListener( 'resize', update );
			update();
		}, root );
	}

	/* --- custom cursor (fine pointers only) --- */
	function initCursor( root ) {
		if ( reduced || ! window.matchMedia || ! window.matchMedia( '(hover: hover) and (pointer: fine)' ).matches ) {
			return;
		}
		each( '[data-wee-cursor]', function ( dot ) {
			if ( dot.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			dot.setAttribute( 'data-wee-ready', '1' );
			document.documentElement.classList.add( 'wee-has-cursor' );
			var x = 0;
			var y = 0;
			var cx = 0;
			var cy = 0;
			var raf = 0;
			function loop() {
				cx += ( x - cx ) * 0.2;
				cy += ( y - cy ) * 0.2;
				dot.style.transform = 'translate3d(' + cx.toFixed( 1 ) + 'px,' + cy.toFixed( 1 ) + 'px,0)';
				raf = window.requestAnimationFrame( loop );
			}
			document.addEventListener( 'pointermove', function ( e ) {
				x = e.clientX;
				y = e.clientY;
				dot.classList.add( 'is-on' );
				if ( ! raf ) {
					cx = x;
					cy = y;
					raf = window.requestAnimationFrame( loop );
				}
				var t = e.target;
				dot.classList.toggle( 'is-link', !! ( t && t.closest && t.closest( 'a,button,[role="button"],input,select,textarea,label' ) ) );
			} );
			document.addEventListener( 'pointerleave', function () {
				dot.classList.remove( 'is-on' );
			} );
		}, root );
	}

	function init( root ) {
		initReveal( root );
		initParallax( root );
		initTilt( root );
		initProgress( root );
		initCursor( root );
	}

	window.WeeMotion = { init: init };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init( document );
		} );
	} else {
		init( document );
	}
}( window, document ) );
