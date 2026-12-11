/**
 * Wee-Builder Tabs element: WAI-ARIA tabs behaviour for every
 * `[data-wee-tabs]` (markup from src/Elements/Core/Tabs.php).
 *
 * - click on a tab shows its panel (aria-selected, roving tabindex, the
 *   other panels get `hidden`);
 * - arrow keys move to the previous/next tab and activate it (Left/Right
 *   for horizontal tabs, Up/Down for vertical ones, from the tablist's
 *   aria-orientation), with wrap-around; Home and End go to the first and
 *   last tab.
 *
 * Without JavaScript the first panel is shown (the server prints the
 * others with `hidden`). Enqueued only on pages with tabs. Plain ES5.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var KEYS = {
		horizontal: { ArrowLeft: -1, ArrowRight: 1, Left: -1, Right: 1 },
		vertical: { ArrowUp: -1, ArrowDown: 1, Up: -1, Down: 1 },
	};

	function tabsOf( root ) {
		var list = root.querySelector( '[role="tablist"]' );
		var out = [];
		var i;
		if ( ! list ) {
			return out;
		}
		for ( i = 0; i < list.children.length; i++ ) {
			if ( list.children[ i ].getAttribute( 'role' ) === 'tab' ) {
				out.push( list.children[ i ] );
			}
		}
		return out;
	}

	function activate( root, tab, focus ) {
		var tabs = tabsOf( root );
		var i;
		var panel;
		var on;
		for ( i = 0; i < tabs.length; i++ ) {
			on = tabs[ i ] === tab;
			tabs[ i ].setAttribute( 'aria-selected', on ? 'true' : 'false' );
			tabs[ i ].setAttribute( 'tabindex', on ? '0' : '-1' );
			panel = document.getElementById( tabs[ i ].getAttribute( 'aria-controls' ) );
			if ( panel ) {
				if ( on ) {
					panel.removeAttribute( 'hidden' );
				} else {
					panel.setAttribute( 'hidden', '' );
				}
			}
		}
		if ( focus && tab ) {
			tab.focus();
		}
	}

	function keyTarget( tabs, current, key, orientation ) {
		var at = tabs.indexOf( current );
		var keys = KEYS[ orientation === 'vertical' ? 'vertical' : 'horizontal' ];
		if ( at < 0 ) {
			return null;
		}
		if ( key === 'Home' ) {
			return tabs[ 0 ];
		}
		if ( key === 'End' ) {
			return tabs[ tabs.length - 1 ];
		}
		if ( Object.prototype.hasOwnProperty.call( keys, key ) ) {
			return tabs[ ( at + keys[ key ] + tabs.length ) % tabs.length ];
		}
		return null;
	}

	/* wee-patch-301: small-screen modes (accordion, toggles, carousel) and auto rotation. */
	function mobileMode( root ) {
		return root.getAttribute( 'data-wee-mobile-on' ) === '1' ? ( root.getAttribute( 'data-wee-tabs-mobile' ) || 'tabs' ) : 'tabs';
	}

	function showOne( tab, on ) {
		var panel = document.getElementById( tab.getAttribute( 'aria-controls' ) );
		tab.setAttribute( 'aria-selected', on ? 'true' : 'false' );
		if ( panel ) {
			if ( on ) {
				panel.removeAttribute( 'hidden' );
			} else {
				panel.setAttribute( 'hidden', '' );
			}
		}
	}

	function setupMobile( root ) {
		var mode = root.getAttribute( 'data-wee-tabs-mobile' );
		var at = parseInt( root.getAttribute( 'data-wee-tabs-at' ), 10 );
		var mq;
		if ( ! mode || mode === 'tabs' || ! at || ! window.matchMedia ) {
			return;
		}
		mq = window.matchMedia( '(max-width: ' + at + 'px)' );
		function apply() {
			var on = !! mq.matches;
			var tabs = tabsOf( root );
			var selected = null;
			var i;
			var panel;
			root.setAttribute( 'data-wee-mobile-on', on ? '1' : '0' );
			root.classList[ on ? 'add' : 'remove' ]( 'is-mobile' );
			root.classList[ on ? 'add' : 'remove' ]( 'wee-tabs--m-' + mode );
			for ( i = 0; i < tabs.length; i++ ) {
				panel = document.getElementById( tabs[ i ].getAttribute( 'aria-controls' ) );
				tabs[ i ].style.order = on && mode !== 'carousel' ? String( i * 2 ) : '';
				if ( panel ) {
					panel.style.order = on && mode !== 'carousel' ? String( ( i * 2 ) + 1 ) : '';
				}
				if ( ! selected && tabs[ i ].getAttribute( 'aria-selected' ) === 'true' ) {
					selected = tabs[ i ];
				}
			}
			if ( ! on || mode === 'carousel' ) {
				activate( root, selected || tabs[ 0 ], false );
			}
		}
		apply();
		if ( mq.addEventListener ) {
			mq.addEventListener( 'change', apply );
		} else if ( mq.addListener ) {
			mq.addListener( apply );
		}
	}

	function setupAutoplay( root ) {
		var ms = parseInt( root.getAttribute( 'data-wee-tabs-autoplay' ), 10 );
		var timer = 0;
		var stopped = false;
		if ( ! ms || ms < 500 || root.hasAttribute( 'data-wee-id' ) ) {
			return;
		}
		if ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) {
			return;
		}
		function bar() {
			root.classList.remove( 'is-rotating' );
			void root.offsetWidth;
			root.classList.add( 'is-rotating' );
		}
		function next() {
			var tabs = tabsOf( root );
			var at = 0;
			var i;
			if ( mobileMode( root ) !== 'tabs' && mobileMode( root ) !== 'carousel' ) {
				return;
			}
			for ( i = 0; i < tabs.length; i++ ) {
				if ( tabs[ i ].getAttribute( 'aria-selected' ) === 'true' ) {
					at = i;
				}
			}
			activate( root, tabs[ ( at + 1 ) % tabs.length ], false );
			bar();
		}
		function start() {
			if ( stopped || timer ) {
				return;
			}
			bar();
			root.classList.remove( 'is-paused' );
			timer = window.setInterval( next, ms );
		}
		function pause() {
			window.clearInterval( timer );
			timer = 0;
			root.classList.add( 'is-paused' );
		}
		function stop() {
			stopped = true;
			pause();
			root.classList.remove( 'is-rotating' );
		}
		root.addEventListener( 'mouseenter', pause );
		root.addEventListener( 'mouseleave', start );
		root.addEventListener( 'focusin', pause );
		root.addEventListener( 'focusout', start );
		root.addEventListener( 'click', stop );
		root.addEventListener( 'keydown', stop );
		start();
	}

	function bind( root ) {
		if ( root.getAttribute( 'data-wee-tabs-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-tabs-ready', '1' );
		root.addEventListener( 'click', function ( event ) {
			var tab = event.target && event.target.closest ? event.target.closest( '[role="tab"]' ) : null;
			var mode = mobileMode( root );
			if ( ! tab || tabsOf( root ).indexOf( tab ) < 0 ) {
				return;
			}
			if ( mode === 'toggle' ) {
				showOne( tab, tab.getAttribute( 'aria-selected' ) !== 'true' );
			} else if ( mode === 'accordion' && tab.getAttribute( 'aria-selected' ) === 'true' ) {
				showOne( tab, false );
			} else {
				activate( root, tab, false );
				if ( mode === 'carousel' && tab.scrollIntoView ) {
					tab.scrollIntoView( { block: 'nearest', inline: 'center' } );
				}
			}
		} );
		root.addEventListener( 'keydown', function ( event ) {
			var tabs = tabsOf( root );
			var list = root.querySelector( '[role="tablist"]' );
			var next = keyTarget( tabs, event.target, event.key, list ? list.getAttribute( 'aria-orientation' ) : '' );
			if ( next ) {
				event.preventDefault();
				activate( root, next, true );
			}
		} );
		setupMobile( root );
		setupAutoplay( root );
	}

	function init( scope ) {
		var list = ( scope || document ).querySelectorAll( '[data-wee-tabs]' );
		var i;
		for ( i = 0; i < list.length; i++ ) {
			bind( list[ i ] );
		}
	}

	window.weeTabs = { init: init, activate: activate, keyTarget: keyTarget };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init();
		} );
	} else {
		init();
	}
} )( window, document );
