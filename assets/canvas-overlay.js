/**
 * Wee-Builder canvas extension: the floating toolbar, "add" buttons in
 * empty columns/containers and the drop indicator. Plain ES5, loaded after
 * canvas.js on the canvas page only.
 *
 * Toolbar placement (P5): above the node when there is room for it above;
 * otherwise inside the node's own top edge (never below it, where it would
 * cover the next element), no wider than the node, moved up from the node's
 * bottom when only its lower part is visible, and in a compact form (16px,
 * no labels) when the node is lower than the toolbar. See
 * toolbarPlacement(), exposed as window.weeCanvasCore.toolbarPlacement for
 * tests.
 *
 * Toolbar (on the hovered node, else the selected one): drag handle
 * (data-wee-drag, used by canvas-drag.js), the type label with its parent
 * chain (click a parent to select it), duplicate, delete and "+" (add after;
 * on a column: add a column after it).
 *
 * Up: { source, type: 'toolbar', action, id }, action =
 *   'duplicate' | 'delete' | 'add' (insert after the node) |
 *   'add-column' (a column after this column) |
 *   'add-into' (an element into this empty column) |
 *   'add-column-into' (a column into this empty container);
 *   { source, type: 'select', id } from the parent chain.
 * Down: window.weeCanvas.setDropIndicator( indicator|null, allowed )
 *   indicator = { kind: 'line', orientation, x, y, length } or
 *               { kind: 'inside', id, x, y, w, h } (viewport coordinates).
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var core = window.weeCanvasCore;
	var SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
	var ICONS = {
		drag: SVG + '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg>',
		duplicate: SVG + '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
		remove: SVG + '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
		add: SVG + '<path d="M12 5v14M5 12h14"/></svg>',
	};
	var overlay;
	var toolbar;
	var indicator;
	var shownFor = null;

	if ( ! core ) {
		return;
	}

	function scrollX() {
		return window.pageXOffset || document.documentElement.scrollLeft || 0;
	}

	function scrollY() {
		return window.pageYOffset || document.documentElement.scrollTop || 0;
	}

	function el( tag, cls, attrs ) {
		var node = document.createElement( tag );
		var key;
		if ( cls ) {
			node.className = cls;
		}
		node.setAttribute( 'data-wee-ui', '1' );
		for ( key in attrs || {} ) {
			if ( Object.prototype.hasOwnProperty.call( attrs, key ) ) {
				node.setAttribute( key, attrs[ key ] );
			}
		}
		return node;
	}

	function button( cls, label, icon, attrs ) {
		var b = el( 'button', 'wee-ctb__btn ' + cls, attrs );
		b.type = 'button';
		b.setAttribute( 'aria-label', label );
		b.setAttribute( 'title', label );
		b.innerHTML = icon;
		return b;
	}

	function label( type ) {
		var labels = core.config.labels || {};
		return typeof labels[ type ] === 'string' ? labels[ type ] : type;
	}

	function ensureOverlay() {
		if ( ! overlay ) {
			overlay = el( 'div', 'wee-canvas-overlay', { id: 'wee-canvas-overlay' } );
			document.body.appendChild( overlay );
		}
		return overlay;
	}

	// Ancestors (outermost first) of a node, as elements.
	function chain( node ) {
		var out = [];
		var cur = node;
		while ( cur && cur !== core.root && cur.nodeType === 1 ) {
			if ( cur.getAttribute( 'data-wee-id' ) ) {
				out.unshift( cur );
			}
			cur = cur.parentNode;
		}
		return out;
	}

	function hideToolbar() {
		if ( toolbar && toolbar.parentNode ) {
			toolbar.parentNode.removeChild( toolbar );
		}
		toolbar = null;
		shownFor = null;
	}

	function build( node ) {
		var id = node.getAttribute( 'data-wee-id' );
		var type = node.getAttribute( 'data-wee-type' ) || '';
		var bar = el( 'div', 'wee-ctb' + ( type === 'container' ? ' wee-ctb--container' : '' ), { role: 'toolbar', 'aria-label': label( type ) } );
		var crumbs = el( 'span', 'wee-ctb__crumbs' );
		var parents = chain( node );
		var i;
		var crumb;
		var start = Math.max( 0, parents.length - 3 );

		bar.appendChild( button( 'wee-ctb__drag', core.t( 'drag', 'Drag to move' ), ICONS.drag, { 'data-wee-drag': id } ) );
		for ( i = start; i < parents.length; i++ ) {
			if ( i > start ) {
				crumbs.appendChild( el( 'span', 'wee-ctb__sep', { 'aria-hidden': 'true' } ) ).appendChild( document.createTextNode( '›' ) );
			}
			if ( parents[ i ] === node ) {
				crumb = el( 'strong', 'wee-ctb__label' );
			} else {
				crumb = el( 'button', 'wee-ctb__crumb', { 'data-select': parents[ i ].getAttribute( 'data-wee-id' ) } );
				crumb.type = 'button';
				crumb.setAttribute( 'title', core.t( 'selectParent', 'Select parent' ) );
			}
			crumb.appendChild( document.createTextNode( label( parents[ i ].getAttribute( 'data-wee-type' ) || '' ) ) );
			crumbs.appendChild( crumb );
		}
		bar.appendChild( crumbs );
		bar.appendChild( button( '', core.t( 'duplicate', 'Duplicate' ), ICONS.duplicate, { 'data-action': 'duplicate', 'data-id': id } ) );
		bar.appendChild( button( '', core.t( 'remove', 'Delete' ), ICONS.remove, { 'data-action': 'delete', 'data-id': id } ) );
		bar.appendChild(
			button(
				'',
				type === 'column' ? core.t( 'addColumn', 'Add a column after this one' ) : core.t( 'addAfter', 'Add after' ),
				ICONS.add,
				{ 'data-action': type === 'column' ? 'add-column' : 'add', 'data-id': id }
			)
		);
		return bar;
	}

	var BAR_HEIGHT = 24;
	var COMPACT_HEIGHT = 16;
	var MIN_INSIDE_WIDTH = 96;

	/**
	 * Where the toolbar goes for a node rect (viewport coordinates). Pure.
	 *
	 * @param {Object} rect     { top, bottom, left, right } of the node.
	 * @param {Object} bar      { height, width } of the toolbar at full size
	 *                          (a number = height, width unknown).
	 * @param {Object} viewport { width, height } (a number = height).
	 * @return {Object} { top, left, mode: 'above'|'inside', compact,
	 *                  maxWidth (px or null) }; viewport coordinates.
	 */
	function toolbarPlacement( rect, bar, viewport ) {
		var h = Number( bar && typeof bar === 'object' ? bar.height : bar ) || BAR_HEIGHT;
		var w = bar && typeof bar === 'object' ? Number( bar.width ) || 0 : 0;
		var vw = viewport && typeof viewport === 'object' ? Number( viewport.width ) || 0 : 0;
		var top = Number( rect.top ) || 0;
		var bottom = Number( rect.bottom ) || 0;
		var left = Math.max( 0, Number( rect.left ) || 0 );
		var right = rect.right === undefined ? left + w : Number( rect.right ) || 0;
		var above = top >= h;
		var compact = false;
		var maxWidth = null;
		var at;

		if ( above ) {
			at = top - h;
		} else {
			// Inside the node's own top edge: it overlays the node (its
			// padding, else its first line), never the next element.
			if ( bottom - top < h ) {
				compact = true;
				h = Math.min( h, COMPACT_HEIGHT );
			}
			at = Math.max( 0, top );
			if ( at + h > bottom ) {
				at = Math.max( top, bottom - h );
			}
			maxWidth = Math.max( MIN_INSIDE_WIDTH, right - left );
			if ( w > maxWidth ) {
				w = maxWidth;
			}
		}

		if ( vw > 0 && w > 0 && left + w > vw ) {
			left = Math.max( 0, vw - w );
		}

		return { top: at, left: left, mode: above ? 'above' : 'inside', compact: compact, maxWidth: maxWidth };
	}

	core.toolbarPlacement = toolbarPlacement;

	function viewportWidth() {
		return window.innerWidth || document.documentElement.clientWidth || 0;
	}

	function viewportHeight() {
		return window.innerHeight || document.documentElement.clientHeight || 0;
	}

	function place() {
		var s = core.state;
		var id = s.dragging || s.editing ? null : s.hover || s.selected;
		var node = id ? core.find( id ) : null;
		var r;
		var at;
		if ( ! node ) {
			hideToolbar();
			return;
		}
		if ( shownFor !== node ) {
			hideToolbar();
			toolbar = build( node );
			ensureOverlay().appendChild( toolbar );
			shownFor = node;
		}
		r = node.getBoundingClientRect();
		toolbar.className = toolbar.className.replace( / ?wee-ctb--(above|below|inside|compact)/g, '' );
		toolbar.style.maxWidth = '';
		at = toolbarPlacement( r, { height: BAR_HEIGHT, width: toolbar.offsetWidth || 0 }, { width: viewportWidth(), height: viewportHeight() } );
		toolbar.className += ' wee-ctb--' + at.mode + ( at.compact ? ' wee-ctb--compact' : '' );
		toolbar.style.maxWidth = at.maxWidth === null ? '' : at.maxWidth + 'px';
		toolbar.style.top = at.top + scrollY() + 'px';
		toolbar.style.left = at.left + scrollX() + 'px';
	}

	// "Add" buttons inside empty columns and containers (rebuilt with the content).
	function addButtons() {
		var all = core.root.querySelectorAll( '.wee-is-empty[data-wee-id]' );
		var i;
		var type;
		var b;
		for ( i = 0; i < all.length; i++ ) {
			type = all[ i ].getAttribute( 'data-wee-type' );
			if ( type !== 'column' && type !== 'container' ) {
				continue;
			}
			b = el( 'button', 'wee-canvas-add', {
				'data-action': type === 'column' ? 'add-into' : 'add-column-into',
				'data-id': all[ i ].getAttribute( 'data-wee-id' ),
			} );
			b.type = 'button';
			b.innerHTML = ICONS.add;
			b.appendChild( document.createTextNode( ' ' + ( type === 'column' ? core.t( 'addElement', 'Add element' ) : core.t( 'addColumnInto', 'Add column' ) ) ) );
			all[ i ].appendChild( b );
		}
	}

	document.addEventListener( 'click', function ( event ) {
		var t = event.target;
		while ( t && t.nodeType === 1 && ! t.getAttribute( 'data-action' ) && ! t.getAttribute( 'data-select' ) ) {
			t = t.parentNode;
		}
		if ( ! t || t.nodeType !== 1 || ! core.isUi( t ) ) {
			return;
		}
		event.preventDefault();
		if ( t.getAttribute( 'data-select' ) ) {
			core.post( { type: 'select', id: t.getAttribute( 'data-select' ) } );
		} else {
			core.post( { type: 'toolbar', action: t.getAttribute( 'data-action' ), id: t.getAttribute( 'data-id' ) } );
		}
	} );

	window.weeCanvas.setDropIndicator = function ( ind, allowed ) {
		var o = ensureOverlay();
		if ( allowed === false ) {
			core.addClass( document.body, 'wee-canvas-drop-denied' );
		} else {
			core.removeClass( document.body, 'wee-canvas-drop-denied' );
		}
		if ( ! ind || typeof ind !== 'object' ) {
			if ( indicator && indicator.parentNode ) {
				indicator.parentNode.removeChild( indicator );
			}
			indicator = null;
			return;
		}
		if ( ! indicator ) {
			indicator = el( 'div', 'wee-drop' );
			o.appendChild( indicator );
		}
		if ( ind.kind === 'inside' ) {
			indicator.className = 'wee-drop wee-drop--inside';
			indicator.style.left = ( Number( ind.x ) || 0 ) + scrollX() + 'px';
			indicator.style.top = ( Number( ind.y ) || 0 ) + scrollY() + 'px';
			indicator.style.width = ( Number( ind.w ) || 0 ) + 'px';
			indicator.style.height = ( Number( ind.h ) || 0 ) + 'px';
		} else if ( ind.orientation === 'vertical' ) {
			indicator.className = 'wee-drop wee-drop--vertical';
			indicator.style.left = ( Number( ind.x ) || 0 ) - 2 + scrollX() + 'px';
			indicator.style.top = ( Number( ind.y ) || 0 ) + scrollY() + 'px';
			indicator.style.width = '4px';
			indicator.style.height = ( Number( ind.length ) || 0 ) + 'px';
		} else {
			indicator.className = 'wee-drop wee-drop--horizontal';
			indicator.style.left = ( Number( ind.x ) || 0 ) + scrollX() + 'px';
			indicator.style.top = ( Number( ind.y ) || 0 ) - 2 + scrollY() + 'px';
			indicator.style.width = ( Number( ind.length ) || 0 ) + 'px';
			indicator.style.height = '4px';
		}
	};

	core.on( 'content', function () {
		shownFor = null;
		addButtons();
		place();
	} );
	core.on( 'selection', place );
	core.on( 'hover', place );
	core.on( 'scroll', place );
	core.on( 'dragging', place );
	core.on( 'editing', place );
	core.on( 'configure', function () {
		shownFor = null;
		place();
	} );

	addButtons();
	place();
} )( window, document );
