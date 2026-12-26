/**
 * Wee-Builder canvas extension: Tabs, Accordion and Nav Menu work inside the
 * editor canvas as they do on the page. Plain ES5, loaded after canvas.js on
 * the canvas page only (the element scripts assets/tabs.js, accordion.js and
 * nav-menu.js are loaded with it).
 *
 * The canvas replaces its whole content on every change. Before that, this
 * file notes per node id which tab is selected, which accordion items are
 * open and whether a nav menu is open; after it, it starts the element
 * scripts on the new markup and puts that state back, so editing a setting
 * does not snap a tab or an item shut.
 *
 * The canvas cancels every click (a click only selects). A click on an
 * accordion item's <summary> therefore opens or closes its <details> here;
 * tab and menu buttons need nothing, their scripts do not rely on the
 * browser's default action.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var core = window.weeCanvasCore;
	var saved = { tabs: {}, details: {}, nav: {} };

	if ( ! core ) {
		return;
	}

	function idOf( el ) {
		return el.getAttribute( 'data-wee-id' ) || '';
	}

	function tabsOf( root ) {
		var list = root.querySelector( '[role="tablist"]' );
		var out = [];
		var i;
		if ( list ) {
			for ( i = 0; i < list.children.length; i++ ) {
				if ( list.children[ i ].getAttribute( 'role' ) === 'tab' ) {
					out.push( list.children[ i ] );
				}
			}
		}
		return out;
	}

	function detailsOf( el ) {
		var out = [];
		var i;
		for ( i = 0; i < el.children.length; i++ ) {
			if ( el.children[ i ].tagName === 'DETAILS' ) {
				out.push( el.children[ i ] );
			}
		}
		return out;
	}

	function remember() {
		var all;
		var tabs;
		var items;
		var open;
		var id;
		var i;
		var j;
		saved = { tabs: {}, details: {}, nav: {} };

		all = core.root.querySelectorAll( '[data-wee-tabs]' );
		for ( i = 0; i < all.length; i++ ) {
			id = idOf( all[ i ] );
			tabs = tabsOf( all[ i ] );
			for ( j = 0; id && j < tabs.length; j++ ) {
				if ( tabs[ j ].getAttribute( 'aria-selected' ) === 'true' ) {
					saved.tabs[ id ] = j;
				}
			}
		}

		all = core.root.querySelectorAll( '[data-wee-id]' );
		for ( i = 0; i < all.length; i++ ) {
			id = idOf( all[ i ] );
			items = detailsOf( all[ i ] );
			if ( id && items.length ) {
				open = [];
				for ( j = 0; j < items.length; j++ ) {
					open.push( !! items[ j ].open );
				}
				saved.details[ id ] = open;
			}
			if ( id && all[ i ].hasAttribute( 'data-wee-nav-menu' ) && core.hasClass( all[ i ], 'is-open' ) ) {
				saved.nav[ id ] = true;
			}
		}
	}

	function restore() {
		var all;
		var tabs;
		var items;
		var id;
		var i;
		var j;

		if ( window.weeTabs ) {
			all = core.root.querySelectorAll( '[data-wee-tabs]' );
			for ( i = 0; i < all.length; i++ ) {
				id = idOf( all[ i ] );
				tabs = tabsOf( all[ i ] );
				if ( id && typeof saved.tabs[ id ] === 'number' && tabs[ saved.tabs[ id ] ] ) {
					window.weeTabs.activate( all[ i ], tabs[ saved.tabs[ id ] ], false );
				}
			}
		}

		all = core.root.querySelectorAll( '[data-wee-id]' );
		for ( i = 0; i < all.length; i++ ) {
			id = idOf( all[ i ] );
			if ( saved.details[ id ] ) {
				items = detailsOf( all[ i ] );
				for ( j = 0; j < items.length; j++ ) {
					items[ j ].open = !! saved.details[ id ][ j ];
				}
			}
			if ( saved.nav[ id ] && window.weeNavMenu ) {
				window.weeNavMenu.setOpen( all[ i ], true );
			}
		}
	}

	function init() {
		if ( window.weeTabs ) {
			window.weeTabs.init( core.root );
		}
		if ( window.weeAccordion ) {
			window.weeAccordion.init( core.root );
		}
		if ( window.weeNavMenu ) {
			window.weeNavMenu.init( core.root );
		}
		if ( window.weeSiteUi ) {
			window.weeSiteUi.init( core.root );
		}
		// wee-patch-1300
		// wee-patch-1301
		if ( window.weeCounter ) {
			window.weeCounter.init();
		}
		if ( window.weeToc ) {
			window.weeToc.init();
		}
		if ( window.weeOsm ) {
			window.weeOsm.init();
		}
		if ( window.weeCarousel ) {
			window.weeCarousel.init();
		}
		if ( window.weeSlider ) {
			window.weeSlider.init();
		}
		if ( window.WeeMotion && window.WeeMotion.rails ) { // wee-patch-1364
			window.WeeMotion.rails( core.root );
		}
		if ( window.WeeWidgets && window.WeeWidgets.canvas ) {
			window.WeeWidgets.canvas( core.root );
		}
	}

	core.on( 'beforecontent', remember );
	core.on( 'content', function () {
		init();
		restore();
	} );

	// Accordion item: the canvas cancelled the click, so toggle it here.
	document.addEventListener(
		'click',
		function ( event ) {
			var el = event.target;
			var details;
			if ( core.isUi( el ) || ( core.state.editing && core.state.editing.contains( el ) ) ) {
				return;
			}
			while ( el && el.nodeType === 1 && el.tagName !== 'SUMMARY' ) {
				if ( el === core.root ) {
					return;
				}
				el = el.parentNode;
			}
			details = el && el.nodeType === 1 ? el.parentNode : null;
			if ( details && details.tagName === 'DETAILS' && core.root.contains( details ) ) {
				details.open = ! details.open;
			}
		},
		true
	);

	// The scripts may arrive after the first content (they are deferred).
	if ( document.readyState !== 'complete' && typeof window.addEventListener === 'function' ) {
		window.addEventListener( 'load', init );
	}
} )( window, document );
