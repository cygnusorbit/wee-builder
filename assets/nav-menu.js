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
		megaInit( scope );
	}

	/* wee-patch-447: mega menu (data-wee-mega). Hover and focus are CSS; JS keeps aria-expanded true, toggles on click, Escape and outside click close. */
	var megaOutside = false;

	function megaSet( root, open ) {
		var t = root.querySelector( '.wee-mega__trigger' );
		root.className = ( ' ' + root.className + ' ' ).replace( ' is-open ', ' ' ).replace( /^\s+|\s+$/g, '' ) + ( open ? ' is-open' : '' );
		if ( t ) {
			t.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
		}
	}

	function megaBind( root ) {
		var t = root.querySelector( '.wee-mega__trigger' );
		var hover = hasClass( root, 'wee-mega--on-hover' );
		if ( ! t || root.getAttribute( 'data-wee-mega-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-mega-ready', '1' );
		t.addEventListener( 'click', function ( event ) {
			var open = ! hasClass( root, 'is-open' );
			if ( t.tagName === 'A' && ! open ) {
				return; // second tap follows the link
			}
			if ( t.tagName === 'A' && window.matchMedia && window.matchMedia( '(hover: hover)' ).matches ) {
				return; // pointer devices follow the link; the panel opens on hover
			}
			event.preventDefault();
			megaSet( root, open );
		} );
		if ( hover ) {
			root.addEventListener( 'mouseenter', function () {
				t.setAttribute( 'aria-expanded', 'true' );
			} );
			root.addEventListener( 'mouseleave', function () {
				if ( ! hasClass( root, 'is-open' ) ) {
					t.setAttribute( 'aria-expanded', 'false' );
				}
			} );
			root.addEventListener( 'focusin', function () {
				t.setAttribute( 'aria-expanded', 'true' );
			} );
			root.addEventListener( 'focusout', function ( event ) {
				if ( ! root.contains( event.relatedTarget ) && ! hasClass( root, 'is-open' ) ) {
					t.setAttribute( 'aria-expanded', 'false' );
				}
			} );
		}
		root.addEventListener( 'keydown', function ( event ) {
			if ( event.key === 'Escape' || event.key === 'Esc' ) {
				megaSet( root, false );
				t.focus();
				root.className += ' is-dismissed';
			}
		} );
		root.addEventListener( 'mouseleave', function () {
			root.className = ( ' ' + root.className + ' ' ).replace( ' is-dismissed ', ' ' ).replace( /^\s+|\s+$/g, '' );
		} );
	}

	function megaInit( scope ) {
		var list = ( scope || document ).querySelectorAll( '[data-wee-mega]' );
		var i;
		if ( ! megaOutside ) {
			megaOutside = true;
			document.addEventListener( 'click', function ( event ) {
				var all = document.querySelectorAll( '[data-wee-mega].is-open' );
				var j;
				for ( j = 0; j < all.length; j++ ) {
					if ( ! all[ j ].contains( event.target ) ) {
						megaSet( all[ j ], false );
					}
				}
			} );
		}
		for ( i = 0; i < list.length; i++ ) {
			megaBind( list[ i ] );
		}
	}

	window.weeNavMenu = { init: init, setOpen: setOpen, megaInit: megaInit };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init();
		} );
	} else {
		init();
	}
} )( window, document );
