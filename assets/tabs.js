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

	function bind( root ) {
		if ( root.getAttribute( 'data-wee-tabs-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-tabs-ready', '1' );
		root.addEventListener( 'click', function ( event ) {
			var tab = event.target && event.target.closest ? event.target.closest( '[role="tab"]' ) : null;
			if ( tab && tabsOf( root ).indexOf( tab ) >= 0 ) {
				activate( root, tab, false );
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
