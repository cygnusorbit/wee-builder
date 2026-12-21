/**
 * Wee-Builder Accordion element: "only one open at a time" for
 * `[data-wee-accordion-single]` (markup from
 * src/Elements/Core/Accordion.php).
 *
 * The items are <details>/<summary>, so they open and close without
 * JavaScript. Browsers that support exclusive <details> (`name`
 * attribute) already close the others; this script does the same where
 * that is missing: when an item opens, its open siblings close. Enqueued
 * only on pages with an accordion. Plain ES5.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	function closeOthers( root, opened ) {
		var items = root.querySelectorAll( 'details' );
		var i;
		for ( i = 0; i < items.length; i++ ) {
			if ( items[ i ] !== opened && items[ i ].parentNode === root && items[ i ].open ) {
				items[ i ].open = false;
			}
		}
	}

	/* Slide open/closed (patch 796). Web Animations API; without it, or with reduced motion, items just toggle. */
	var ITEM = '.wee-accordion__item, .wee-faq__item';
	var MS = 280;

	function reduced() {
		return window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	}

	function slide( item, opening ) {
		var from;
		var to;
		var anim;
		if ( item._weeAnim ) {
			item._weeAnim.cancel();
		}
		item.style.overflow = 'hidden';
		if ( opening ) {
			from = item.offsetHeight;
			item.open = true;
			to = item.offsetHeight;
		} else {
			from = item.offsetHeight;
			item.open = false;
			to = item.offsetHeight;
			item.open = true;
		}
		anim = item.animate( { height: [ from + 'px', to + 'px' ] }, { duration: MS, easing: 'ease' } );
		item._weeAnim = anim;
		anim.onfinish = function () {
			item._weeAnim = null;
			item.style.overflow = '';
			if ( ! opening ) {
				item.open = false;
			}
		};
		anim.oncancel = function () {
			item.style.overflow = '';
		};
	}

	function onSummary( event ) {
		var summary = event.currentTarget;
		var item = summary.parentNode;
		var root = item.parentNode;
		var siblings;
		var i;
		if ( ! item.animate || reduced() ) {
			return;
		}
		event.preventDefault();
		if ( item.open && ! item._weeAnim ) {
			slide( item, false );
			return;
		}
		if ( item._weeAnim && ! item.open ) {
			return;
		}
		if ( root && ( root.hasAttribute( 'data-wee-accordion-single' ) || item.getAttribute( 'name' ) ) ) {
			siblings = root.querySelectorAll( ITEM );
			for ( i = 0; i < siblings.length; i++ ) {
				if ( siblings[ i ] !== item && siblings[ i ].open && siblings[ i ].parentNode === root ) {
					slide( siblings[ i ], false );
				}
			}
		}
		if ( ! item.open ) {
			item.removeAttribute( 'name' );
			slide( item, true );
		}
	}

	function bindSlide( scope ) {
		var list = ( scope || document ).querySelectorAll( ITEM );
		var i;
		var summary;
		for ( i = 0; i < list.length; i++ ) {
			summary = list[ i ].querySelector( 'summary' );
			if ( summary && ! summary.getAttribute( 'data-wee-slide' ) ) {
				summary.setAttribute( 'data-wee-slide', '1' );
				summary.addEventListener( 'click', onSummary );
			}
		}
	}

	function bind( root ) {
		var items;
		var i;
		if ( root.getAttribute( 'data-wee-accordion-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-accordion-ready', '1' );
		items = root.querySelectorAll( 'details' );
		for ( i = 0; i < items.length; i++ ) {
			// The toggle event does not bubble: listen on each item.
			items[ i ].addEventListener( 'toggle', function ( event ) {
				if ( event.target.open ) {
					closeOthers( root, event.target );
				}
			} );
		}
	}

	function init( scope ) {
		bindSlide( scope );
		var list = ( scope || document ).querySelectorAll( '[data-wee-accordion-single]' );
		var i;
		for ( i = 0; i < list.length; i++ ) {
			bind( list[ i ] );
		}
	}

	window.weeAccordion = { init: init, closeOthers: closeOthers };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init();
		} );
	} else {
		init();
	}
} )( window, document );
