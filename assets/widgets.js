/**
 * Wee-Builder widgets: Copy buttons, countdown, pricing period toggle,
 * before/after slider, click-to-load video and the dismissible announcement
 * bar. Plain ES5, no dependencies; every widget is readable without this file.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	function each( selector, fn, root ) {
		var list = ( root || document ).querySelectorAll( selector );
		for ( var i = 0; i < list.length; i++ ) {
			fn( list[ i ] );
		}
	}

	function flash( btn ) {
		var done = btn.getAttribute( 'data-done' ) || 'Copied';
		var t = btn.querySelector( '.wee-share__t' ) || btn;
		var label = btn.getAttribute( 'data-label' ) || t.textContent;
		t.textContent = done;
		window.setTimeout( function () {
			t.textContent = label;
		}, 1600 );
	}

	function copyText( text, btn ) {
		function fallback() {
			var ta = document.createElement( 'textarea' );
			ta.value = text;
			ta.setAttribute( 'readonly', '' );
			ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
			document.body.appendChild( ta );
			ta.select();
			try {
				document.execCommand( 'copy' );
			} catch ( e ) {}
			document.body.removeChild( ta );
			flash( btn );
		}
		if ( window.navigator.clipboard && window.navigator.clipboard.writeText ) {
			window.navigator.clipboard.writeText( text ).then( function () {
				flash( btn );
			}, fallback );
		} else {
			fallback();
		}
	}

	function initCopy( root ) {
		each( '[data-wee-copy]', function ( btn ) {
			if ( btn.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			btn.setAttribute( 'data-wee-ready', '1' );
			btn.addEventListener( 'click', function () {
				var code = btn.closest( '.wee-code' );
				var el = code && code.querySelector( 'code' );
				copyText( el ? el.textContent : '', btn );
			} );
		}, root );
		each( '[data-wee-copy-url]', function ( btn ) {
			if ( btn.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			btn.setAttribute( 'data-wee-ready', '1' );
			btn.addEventListener( 'click', function () {
				copyText( btn.getAttribute( 'data-wee-copy-url' ) || window.location.href, btn );
			} );
		}, root );
	}

	function pad( n ) {
		return n < 10 ? '0' + n : String( n );
	}

	function initCountdown( root ) {
		each( '[data-wee-countdown]', function ( box ) {
			if ( box.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			box.setAttribute( 'data-wee-ready', '1' );
			var end = parseInt( box.getAttribute( 'data-wee-countdown' ), 10 ) * 1000;
			var local = ( box.getAttribute( 'data-wee-countdown-local' ) || '' ).match( /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/ );
			if ( local ) {
				/* wee-patch-301: the end date in the visitor's own time zone. */
				end = new Date( +local[ 1 ], +local[ 2 ] - 1, +local[ 3 ], +local[ 4 ], +local[ 5 ] ).getTime();
			}
			var nums = {};
			each( '[data-wee-cd]', function ( n ) {
				nums[ n.getAttribute( 'data-wee-cd' ) ] = n;
			}, box );
			var timer = 0;
			function tick() {
				var left = Math.max( 0, Math.floor( ( end - Date.now() ) / 1000 ) );
				if ( nums.days ) {
					nums.days.textContent = pad( Math.floor( ( nums.weeks ? left % 604800 : left ) / 86400 ) );
					if ( nums.weeks ) {
						nums.weeks.textContent = pad( Math.floor( left / 604800 ) );
					}
					nums.hours.textContent = pad( Math.floor( ( left % 86400 ) / 3600 ) );
					nums.minutes.textContent = pad( Math.floor( ( left % 3600 ) / 60 ) );
					nums.seconds.textContent = pad( left % 60 );
				}
				if ( left <= 0 ) {
					box.classList.add( 'is-over' );
					var msg = box.querySelector( '.wee-countdown__expired' );
					if ( msg ) {
						msg.hidden = false;
					}
					window.clearInterval( timer );
				}
			}
			tick();
			timer = window.setInterval( tick, 1000 );
		}, root );
	}

	function initPricing( root ) {
		each( '[data-wee-ptoggle]', function ( box ) {
			if ( box.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			box.setAttribute( 'data-wee-ready', '1' );
			var sw = box.querySelector( '.wee-ptoggle__switch' );
			var scope = box.closest( '.wee-container' ) || document.documentElement;
			if ( ! sw ) {
				return;
			}
			function set( yearly ) {
				sw.setAttribute( 'aria-checked', yearly ? 'true' : 'false' );
				scope.setAttribute( 'data-wee-period', yearly ? 'yearly' : 'monthly' );
				each( '.wee-ptoggle__label', function ( l ) {
					l.classList.toggle( 'is-on', ( l.getAttribute( 'data-for' ) === 'yearly' ) === yearly );
				}, box );
			}
			sw.addEventListener( 'click', function () {
				set( sw.getAttribute( 'aria-checked' ) !== 'true' );
			} );
		}, root );
	}

	function initPricingTable( root ) {
		var KEY = 'wee-bill';
		var all = document.querySelectorAll( '[data-wee-ptable]' );

		function apply( box, period ) {
			box.setAttribute( 'data-wee-period', period );
			each( '.wee-ptable__seg', function ( b ) {
				b.setAttribute( 'aria-pressed', b.getAttribute( 'data-set' ) === period ? 'true' : 'false' );
			}, box );
			each( '.wee-ptable__switch', function ( sw ) {
				sw.setAttribute( 'aria-checked', period === 'yearly' ? 'true' : 'false' );
			}, box );
		}

		each( '[data-wee-ptable]', function ( box ) {
			if ( box.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			box.setAttribute( 'data-wee-ready', '1' );
			var remember = box.getAttribute( 'data-remember' ) === '1';
			var saved = null;
			try { saved = remember ? window.localStorage.getItem( KEY ) : null; } catch ( e ) {}
			if ( saved === 'yearly' || saved === 'monthly' ) {
				apply( box, saved );
			}
			function choose( period ) {
				apply( box, period );
				if ( ! remember ) { return; }
				try { window.localStorage.setItem( KEY, period ); } catch ( e ) {}
				each( '[data-wee-ptable][data-remember="1"]', function ( other ) { apply( other, period ); } );
			}
			each( '.wee-ptable__seg', function ( b ) {
				b.addEventListener( 'click', function () { choose( b.getAttribute( 'data-set' ) ); } );
			}, box );
			each( '.wee-ptable__switch', function ( sw ) {
				sw.addEventListener( 'click', function () { choose( sw.getAttribute( 'aria-checked' ) === 'true' ? 'monthly' : 'yearly' ); } );
			}, box );
		}, root );
		return all;
	}

	var pillPicks = {};

	/* Content that belongs to a pill carries wee-when-NAME-N; it shows only while every such group is on N. */
	function applyWhen() {
		each( '[class*="wee-when-"]', function ( el ) {
			var m = el.className.match( /wee-when-[A-Za-z0-9_]+-\d+/g ) || [];
			var on = true;
			for ( var i = 0; i < m.length; i++ ) {
				var p = m[ i ].match( /^wee-when-([A-Za-z0-9_]+)-(\d+)$/ );
				if ( p && pillPicks[ p[ 1 ] ] !== undefined && pillPicks[ p[ 1 ] ] !== parseInt( p[ 2 ], 10 ) ) { on = false; }
			}
			el.classList.toggle( 'wee-is-off', ! on );
		} );
	}

	function initPillGroups( root ) {
		each( '.wee-pills', function ( box ) {
			if ( box.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			box.setAttribute( 'data-wee-ready', '1' );
			var items = box.querySelectorAll( '.wee-button' );
			var gm = ( box.className || '' ).match( /wee-pills--([A-Za-z0-9_]+)/ );
			var gname = gm ? gm[ 1 ] : '';
			function pick( on ) {
				for ( var i = 0; i < items.length; i++ ) {
					var is = items[ i ] === on;
					if ( is && gname ) { pillPicks[ gname ] = i; }
					items[ i ].classList.toggle( 'is-active', is );
					items[ i ].setAttribute( 'aria-pressed', is ? 'true' : 'false' );
				}
				if ( gname ) { applyWhen(); }
			}
			for ( var i = 0; i < items.length; i++ ) {
				( function ( b ) {
					b.addEventListener( 'click', function ( e ) {
						var h = b.getAttribute( 'href' );
						if ( ! h || h === '#' ) { e.preventDefault(); }
						pick( b );
					} );
				}( items[ i ] ) );
			}
			if ( items.length ) { pick( items[ 0 ] ); }
		}, root );
	}

	function initBeforeAfter( root ) {
		each( '[data-wee-ba]', function ( box ) {
			if ( box.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			box.setAttribute( 'data-wee-ready', '1' );
			var range = box.querySelector( '.wee-ba__range' );
			var vertical = box.getAttribute( 'data-wee-ba-orient' ) === 'vertical';
			var move = box.getAttribute( 'data-wee-ba-move' ) || 'drag_click';
			var dragging = false;
			var current = range ? parseFloat( range.value ) : 50;
			function set( p ) {
				current = Math.max( 0, Math.min( 100, p ) );
				box.style.setProperty( '--wee-ba', current + '%' );
				if ( range ) {
					range.value = String( Math.round( current ) );
				}
			}
			function at( e ) {
				var r = box.getBoundingClientRect();
				return vertical ? ( ( e.clientY - r.top ) / ( r.height || 1 ) ) * 100 : ( ( e.clientX - r.left ) / ( r.width || 1 ) ) * 100;
			}
			function side( e ) {
				box.setAttribute( 'data-side', at( e ) < current ? 'before' : 'after' );
			}
			if ( range ) {
				range.addEventListener( 'input', function () {
					set( parseFloat( range.value ) );
				} );
			}
			/* wee-patch-302: pointer handling for both orientations and the three movement modes. */
			if ( ! window.PointerEvent ) {
				return;
			}
			box.classList.add( 'is-js' );
			box.addEventListener( 'pointerdown', function ( e ) {
				var r = box.getBoundingClientRect();
				var size = vertical ? r.height : r.width;
				var near = Math.abs( at( e ) - current ) * size / 100 <= 28;
				if ( move === 'hover' && e.pointerType === 'mouse' ) {
					return;
				}
				if ( move === 'drag' && ! near ) {
					return;
				}
				dragging = true;
				if ( move !== 'drag' ) {
					set( at( e ) );
				}
				if ( box.setPointerCapture ) {
					box.setPointerCapture( e.pointerId );
				}
				e.preventDefault();
			} );
			box.addEventListener( 'pointermove', function ( e ) {
				side( e );
				if ( dragging || ( move === 'hover' && e.pointerType === 'mouse' ) ) {
					set( at( e ) );
				}
			} );
			function end() {
				dragging = false;
			}
			box.addEventListener( 'pointerup', end );
			box.addEventListener( 'pointercancel', end );
			box.addEventListener( 'pointerleave', function () {
				box.removeAttribute( 'data-side' );
			} );
		}, root );
	}

	function initVideo( root ) {
		each( '[data-wee-video]', function ( box ) {
			if ( box.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			box.setAttribute( 'data-wee-ready', '1' );
			var btn = box.querySelector( '.wee-video__play' );
			if ( ! btn ) {
				return;
			}
			btn.addEventListener( 'click', function () {
				var src = box.getAttribute( 'data-wee-video' ) || '';
				if ( ! /^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test( src ) ) {
					return;
				}
				var frame = document.createElement( 'iframe' );
				frame.src = src;
				frame.setAttribute( 'allow', 'autoplay; fullscreen; picture-in-picture' );
				frame.setAttribute( 'allowfullscreen', '' );
				frame.setAttribute( 'title', 'Video' );
				box.innerHTML = '';
				box.appendChild( frame );
			} );
		}, root );
	}

	function initAnnounce( root ) {
		each( '[data-wee-announce]', function ( bar ) {
			if ( bar.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			bar.setAttribute( 'data-wee-ready', '1' );
			var key = 'wee:' + bar.getAttribute( 'data-wee-announce' );
			try {
				if ( window.localStorage.getItem( key ) ) {
					bar.hidden = true;
				}
			} catch ( e ) {}
			var close = bar.querySelector( '.wee-announce__close' );
			if ( close ) {
				close.addEventListener( 'click', function () {
					bar.hidden = true;
					try {
						window.localStorage.setItem( key, '1' );
					} catch ( e ) {}
				} );
			}
		}, root );
	}

	function initScheme( root ) {
		each( '[data-wee-scheme-toggle]', function ( btn ) {
			if ( btn.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			btn.setAttribute( 'data-wee-ready', '1' );
			var html = document.documentElement;
			function isDark() {
				var t = html.getAttribute( 'data-wee-theme' );
				if ( t ) {
					return t === 'dark';
				}
				return !! ( window.matchMedia && window.matchMedia( '(prefers-color-scheme: dark)' ).matches );
			}
			function paint() {
				var dark = isDark();
				btn.setAttribute( 'aria-pressed', dark ? 'true' : 'false' );
				var label = btn.querySelector( '.wee-scheme__label' );
				if ( label ) {
					label.textContent = dark ? btn.getAttribute( 'data-light' ) : btn.getAttribute( 'data-dark' );
				}
			}
			btn.addEventListener( 'click', function () {
				var next = isDark() ? 'light' : 'dark';
				html.setAttribute( 'data-wee-theme', next );
				try {
					window.localStorage.setItem( 'wee-theme', next );
				} catch ( e ) {}
				each( '[data-wee-scheme-toggle]', function ( b ) {
					b.dispatchEvent( new window.CustomEvent( 'wee:scheme' ) );
				} );
			} );
			btn.addEventListener( 'wee:scheme', paint );
			paint();
		}, root );
	}

	/* wee-patch-301: Gallery infinite scrolling, the Load More button presses itself when it comes near. */
	function initInfinite( root ) {
		if ( ! window.IntersectionObserver ) {
			return;
		}
		each( '[data-wee-infinite]', function ( btn ) {
			if ( btn.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			btn.setAttribute( 'data-wee-ready', '1' );
			var io = new window.IntersectionObserver( function ( entries ) {
				for ( var i = 0; i < entries.length; i++ ) {
					if ( entries[ i ].isIntersecting ) {
						if ( ! btn.parentNode ) {
							io.disconnect();
							return;
						}
						btn.click();
						if ( ! btn.parentNode ) {
							io.disconnect();
						} else {
							io.unobserve( btn );
							window.setTimeout( function () {
								if ( btn.parentNode ) {
									io.observe( btn );
								}
							}, 400 );
						}
					}
				}
			}, { rootMargin: '0px 0px 200px 0px' } );
			io.observe( btn );
		}, root );
	}

	function init( root ) {
		initInfinite( root );
		initScheme( root );
		initCopy( root );
		initCountdown( root );
		initPricing( root );
		initPricingTable( root );
		initPillGroups( root );
		initBeforeAfter( root );
		initVideo( root );
		initAnnounce( root );
	}

	// wee-patch-1300: the parts that are safe to start again in the editor canvas (no auto
	// clicking, no dismissed announcement hidden from the person editing it).
	function initCanvas( root ) {
		initCountdown( root );
		initPricing( root );
		initPricingTable( root );
		initPillGroups( root );
		initBeforeAfter( root );
	}

	window.WeeWidgets = { init: init, canvas: initCanvas };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			if ( ! window.weeCanvasCore ) {
				init( document );
			}
		} );
	} else if ( ! window.weeCanvasCore ) {
		init( document );
	}
}( window, document ) );
