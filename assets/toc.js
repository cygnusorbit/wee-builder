/**
 * Wee-Builder table of contents (patch 860). Any element with class "wee-toc" gets a list of links to the
 * h2/h3 headings found in ".wee-post-content" (override with data-source="css selector"). Headings without an id
 * get one. The heading in view is marked with .is-active (aria-current="true"). No-op when there are no headings.
 */
( function ( window, document ) {
	'use strict';

	function slug( text, used ) {
		var base = ( text || '' ).toLowerCase().replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' ) || 'section';
		var id = base;
		var n = 2;
		while ( used[ id ] || document.getElementById( id ) ) {
			id = base + '-' + n++;
		}
		used[ id ] = true;
		return id;
	}

	function build( root ) {
		if ( root.getAttribute( 'data-wee-toc-ready' ) ) {
			return;
		}
		root.setAttribute( 'data-wee-toc-ready', '1' );

		var source = document.querySelector( root.getAttribute( 'data-source' ) || '.wee-post-content' );
		var heads = source ? source.querySelectorAll( 'h2, h3' ) : [];
		var holder = root.querySelector( '.wee-toc__list' );

		if ( ! heads.length ) {
			root.hidden = true;
			return;
		}

		if ( ! holder ) {
			holder = document.createElement( 'ol' );
			holder.className = 'wee-toc__list';
			root.appendChild( holder );
		}

		var used = {};
		var links = [];
		Array.prototype.forEach.call( heads, function ( h ) {
			if ( ! h.id ) {
				h.id = slug( h.textContent, used );
			}
			var li = document.createElement( 'li' );
			li.className = 'wee-toc__item wee-toc__item--' + h.tagName.toLowerCase();
			var a = document.createElement( 'a' );
			a.href = '#' + h.id;
			a.textContent = h.textContent;
			li.appendChild( a );
			holder.appendChild( li );
			links.push( { head: h, link: a } );
		} );

		function mark() {
			var current = links[ 0 ];
			links.forEach( function ( item ) {
				if ( item.head.getBoundingClientRect().top <= 140 ) {
					current = item;
				}
			} );
			links.forEach( function ( item ) {
				var on = item === current;
				item.link.classList.toggle( 'is-active', on );
				if ( on ) {
					item.link.setAttribute( 'aria-current', 'true' );
				} else {
					item.link.removeAttribute( 'aria-current' );
				}
			} );
		}

		window.addEventListener( 'scroll', mark, { passive: true } );
		window.addEventListener( 'resize', mark );
		mark();
	}

	window.weeToc = { init: init }; // wee-patch-1301

	function init() {
		Array.prototype.forEach.call( document.querySelectorAll( '.wee-toc' ), build );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
}( window, document ) );
