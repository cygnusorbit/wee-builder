/**
 * Wee-Builder site UI: small behaviours shared by the header, footer and section elements
 * (sticky bar, back-to-top button, rotating words, newsletter demo, scroll-down arrow).
 * Each element adds its own block below (see the wee-patch markers); `init(scope)` binds them.
 * Plain ES5, one scroll listener for all of them, nothing runs inside the editor canvas that
 * would hide content.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var inits = [];
	var scrollers = [];
	var scrollBound = false;
	var ticking = false;
	var lastY = 0;
	var dir = 'none';

	function hasClass( el, name ) {
		return ( ' ' + el.className + ' ' ).indexOf( ' ' + name + ' ' ) >= 0;
	}

	function addClass( el, name ) {
		if ( ! hasClass( el, name ) ) {
			el.className = ( el.className + ' ' + name ).replace( /^\s+|\s+$/g, '' );
		}
	}

	function removeClass( el, name ) {
		el.className = ( ' ' + el.className + ' ' ).replace( ' ' + name + ' ', ' ' ).replace( /^\s+|\s+$/g, '' );
	}

	function toggleClass( el, name, on ) {
		if ( on ) {
			addClass( el, name );
		} else {
			removeClass( el, name );
		}
	}

	function reduced() {
		return !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	}

	function inCanvas() {
		return !! document.body && hasClass( document.body, 'wee-canvas-body' );
	}

	function pageY() {
		return window.pageYOffset || document.documentElement.scrollTop || 0;
	}

	function scrollToY( y ) {
		if ( reduced() || ! ( 'scrollBehavior' in document.documentElement.style ) ) {
			window.scrollTo( 0, y );
		} else {
			window.scrollTo( { top: y, behavior: 'smooth' } );
		}
	}

	function runScrollers() {
		var y = pageY();
		var i;
		ticking = false;
		if ( y > lastY + 2 ) {
			dir = 'down';
		} else if ( y < lastY - 2 ) {
			dir = 'up';
		}
		lastY = y;
		for ( i = 0; i < scrollers.length; i++ ) {
			scrollers[ i ]( y, dir );
		}
	}

	function onScroll() {
		if ( ! ticking ) {
			ticking = true;
			( window.requestAnimationFrame || function ( fn ) {
				window.setTimeout( fn, 16 );
			} )( runScrollers );
		}
	}

	function addScroller( fn ) {
		scrollers.push( fn );
		if ( ! scrollBound ) {
			scrollBound = true;
			window.addEventListener( 'scroll', onScroll, false );
			window.addEventListener( 'resize', onScroll, false );
		}
	}

	function each( scope, selector, fn ) {
		var list = ( scope || document ).querySelectorAll( selector );
		var i;
		for ( i = 0; i < list.length; i++ ) {
			fn( list[ i ] );
		}
	}

	function ready( el ) {
		if ( el.getAttribute( 'data-wee-ready' ) ) {
			return false;
		}
		el.setAttribute( 'data-wee-ready', '1' );
		return true;
	}

	/* wee-patch-451: sticky bar */
	( function () {
		// Sticky bar: hidden until the page is scrolled past data-after pixels, then slides in.
		function update( y, direction ) {
			each( document, '[data-wee-sticky]', function ( bar ) {
				var after = parseInt( bar.getAttribute( 'data-after' ), 10 ) || 0;
				var onlyUp = bar.getAttribute( 'data-up' ) === '1';
				toggleClass( bar, 'is-visible', y > after && ( ! onlyUp || direction === 'up' ) );
			} );
		}
		inits.push( function ( scope ) {
			if ( inCanvas() ) {
				return;
			}
			each( scope, '[data-wee-sticky]', function ( bar ) {
				if ( ready( bar ) ) {
					addClass( bar, 'wee-sticky--js' );
				}
			} );
		} );
		addScroller( update );
	}() );

	/* wee-patch-452: back to top */
	( function () {
		// Back to top: shown after data-after pixels; scrolls smoothly (instantly with reduced motion).
		function update( y ) {
			each( document, '[data-wee-totop]', function ( button ) {
				var after = parseInt( button.getAttribute( 'data-after' ), 10 ) || 0;
				toggleClass( button, 'is-visible', y > after );
			} );
		}
		inits.push( function ( scope ) {
			if ( inCanvas() ) {
				return;
			}
			each( scope, '[data-wee-totop]', function ( button ) {
				if ( ! ready( button ) ) {
					return;
				}
				addClass( button, 'wee-totop--js' );
				button.addEventListener( 'click', function () {
					scrollToY( 0 );
					if ( document.body ) {
						document.body.setAttribute( 'tabindex', '-1' );
						document.body.focus( { preventScroll: true } );
						document.body.removeAttribute( 'tabindex' );
					}
				} );
			} );
		} );
		addScroller( update );
	}() );

	/* wee-patch-454: newsletter form */
	( function () {
		// Newsletter demo mode (no form action set): show the thank-you message instead of submitting.
		inits.push( function ( scope ) {
			each( scope, '[data-wee-news-demo]', function ( form ) {
				if ( ! ready( form ) ) {
					return;
				}
				form.addEventListener( 'submit', function ( event ) {
					var message = form.querySelector( '.wee-news__msg' );
					event.preventDefault();
					addClass( form, 'is-done' );
					if ( message ) {
						message.hidden = false;
					}
				} );
			} );
		} );
	}() );

	/* wee-patch-455: rotating text */
	( function () {
		// Rotating words: one word is shown at a time; with reduced motion or in the editor the first word stays.
		inits.push( function ( scope ) {
			each( scope, '[data-wee-rot]', function ( el ) {
				var words;
				var index = 0;
				var timer;
				if ( ! ready( el ) || inCanvas() || reduced() ) {
					return;
				}
				words = el.querySelectorAll( '.wee-rot__word' );
				if ( words.length < 2 ) {
					return;
				}
				timer = window.setInterval( function () {
					if ( ! document.body.contains( el ) ) {
						window.clearInterval( timer );
						return;
					}
					removeClass( words[ index ], 'is-active' );
					index = ( index + 1 ) % words.length;
					addClass( words[ index ], 'is-active' );
				}, parseInt( el.getAttribute( 'data-interval' ), 10 ) || 3000 );
			} );
		} );
	}() );

	/* wee-patch-456: scroll down */
	( function () {
		// Scroll-down arrow: smooth scroll to the #anchor, or one section further when no anchor is set.
		inits.push( function ( scope ) {
			each( scope, '[data-wee-scrolldown]', function ( link ) {
				if ( ! ready( link ) || inCanvas() ) {
					return;
				}
				link.addEventListener( 'click', function ( event ) {
					var href = link.getAttribute( 'href' ) || '';
					var target = null;
					var section;
					if ( href.length > 1 && href.charAt( 0 ) !== '#' ) {
						return;
					}
					if ( href.length > 1 ) {
						try {
							target = document.querySelector( href );
						} catch ( error ) {
							target = null;
						}
					}
					event.preventDefault();
					if ( target ) {
						scrollToY( target.getBoundingClientRect().top + pageY() );
						return;
					}
					section = link.closest ? link.closest( 'section, .wee-container' ) : null;
					scrollToY( pageY() + ( section || link ).getBoundingClientRect().bottom );
				} );
			} );
		} );
	}() );

	/* wee-site-ui:modules */

	function init( scope ) {
		var i;
		for ( i = 0; i < inits.length; i++ ) {
			inits[ i ]( scope || document );
		}
		runScrollers();
	}

	window.weeSiteUi = { init: init };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init( document );
		} );
	} else {
		init( document );
	}
}( window, document ) );
