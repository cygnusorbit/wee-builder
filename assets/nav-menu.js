/**
 * Wee-Builder Nav Menu element: the mobile menu button of every
 * `[data-wee-nav-menu]` (markup from src/Elements/Core/NavMenu.php).
 *
 * Adds `wee-nav-menu--js` (only then does the CSS fold the list behind the
 * button below the chosen breakpoint, so without JavaScript the whole menu
 * stays visible). The button toggles `is-open` and aria-expanded; Escape
 * closes the open menu and puts the focus back on the button; a click
 * outside closes it too. Enqueued only on pages with a nav menu. Plain ES5.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var OPEN = 'is-open';
	var outsideBound = false;

	function hasClass( el, name ) {
		return ( ' ' + el.className + ' ' ).indexOf( ' ' + name + ' ' ) >= 0;
	}

	function setOpen( root, open ) {
		var button = root.querySelector( '.wee-nav-menu__toggle' );
		if ( ! button ) {
			return;
		}
		if ( open && ! hasClass( root, OPEN ) ) {
			root.className += ' ' + OPEN;
		} else if ( ! open ) {
			root.className = ( ' ' + root.className + ' ' ).replace( ' ' + OPEN + ' ', ' ' ).replace( /^\s+|\s+$/g, '' );
		}
		button.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
	}

	function bind( root ) {
		var button = root.querySelector( '.wee-nav-menu__toggle' );
		if ( ! button || root.getAttribute( 'data-wee-nav-menu-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-nav-menu-ready', '1' );
		root.className += ' wee-nav-menu--js';
		button.addEventListener( 'click', function () {
			setOpen( root, ! hasClass( root, OPEN ) );
		} );
		root.addEventListener( 'keydown', function ( event ) {
			if ( ( event.key === 'Escape' || event.key === 'Esc' ) && hasClass( root, OPEN ) ) {
				setOpen( root, false );
				button.focus();
			}
		} );
	}

	// One listener for every menu (and none left behind when the editor canvas replaces its content).
	function closeOutside( event ) {
		var list = document.querySelectorAll( '[data-wee-nav-menu]' );
		var i;
		for ( i = 0; i < list.length; i++ ) {
			if ( hasClass( list[ i ], OPEN ) && ! list[ i ].contains( event.target ) ) {
				setOpen( list[ i ], false );
			}
		}
	}

	function init( scope ) {
		var list = ( scope || document ).querySelectorAll( '[data-wee-nav-menu]' );
		var i;
		if ( ! outsideBound ) {
			outsideBound = true;
			document.addEventListener( 'click', closeOutside );
		}
		for ( i = 0; i < list.length; i++ ) {
			bind( list[ i ] );
		}
	}

	window.weeNavMenu = { init: init, setOpen: setOpen };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init();
		} );
	} else {
		init();
	}
} )( window, document );
