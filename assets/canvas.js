/**
 * Wee-Builder editor canvas script (loaded only by the canvas page,
 * src/Canvas/CanvasPage.php, inside the editor's iframe). Plain ES5, no
 * build step. This file is the core; the P3 extensions (canvas-overlay.js:
 * toolbars and drop indicator, canvas-inline.js: inline text editing,
 * canvas-drag.js: drag handles and column resize) plug into
 * window.weeCanvasCore and add their own weeCanvas methods.
 *
 * Down (called by the editor's CanvasBridge, same origin):
 *   window.weeCanvas.setContent( html, css )   replace the page content and
 *                                              the per-document CSS (kept
 *                                              back while text is edited);
 *   window.weeCanvas.setSelection( id, ids )   class wee-canvas-selected on
 *                                              the primary id and every id
 *                                              in ids (multi-select);
 *   window.weeCanvas.setHover( id|null )       class wee-canvas-hover;
 *   window.weeCanvas.configure( options )      labels, i18n, editable types,
 *                                              sanitize(), clipboard;
 *   window.weeCanvas.getRects()                [{ id, x, y, w, h }] of every
 *                                              node (viewport coordinates);
 *   window.weeCanvas.viewport()                { w, h };
 *   window.weeCanvas.scrollBy( dy )            auto-scroll while dragging;
 *   window.weeCanvas.setDragging( on )         no hover/toolbars during a drag.
 * Up (window.parent.postMessage( data, own origin )), data =
 *   { source: 'wee-canvas', type: 'ready' }
 *   { source, type: 'select', id|null, toggle? } click (Shift/Ctrl/Cmd: toggle);
 *   { source, type: 'hover', id|null }         innermost [data-wee-id] under the pointer;
 *   { source, type: 'contextmenu', id, x, y }  right click, x/y relative to the iframe;
 *   { source, type: 'keydown', key, ctrlKey, metaKey, shiftKey, altKey }
 *        Ctrl/Cmd+Z/Y/S/D/C/X/V, Delete, Backspace, Escape, Enter,
 *        Alt+arrows (never while text is being edited).
 *   The core emits 'beforecontent' / 'content' hooks around a content swap;
 *   canvas-widgets.js uses them to keep Tabs, Accordion and Nav Menu working.
 *   The extensions add 'toolbar', 'inline', 'dragstart', 'dragmove',
 *   'dragend' and 'resize' messages (see their files).
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var SOURCE = 'wee-canvas';
	var SELECTED = 'wee-canvas-selected';
	var HOVER = 'wee-canvas-hover';
	var MOD_KEYS = { z: true, y: true, s: true, d: true };
	var PLAIN_KEYS = { Delete: true, Backspace: true, Escape: true, Enter: true };
	var ALT_KEYS = { ArrowUp: true, ArrowDown: true, ArrowLeft: true, ArrowRight: true };

	var root = document.getElementById( 'wee-canvas-root' );
	var style = document.createElement( 'style' );
	var state = { selected: null, selectedIds: [], hover: null, reported: null, editing: null, dragging: false, pending: null };
	var hooks = {};
	var config = { labels: {}, i18n: {}, editable: {} };
	var core;

	// A page template that prints no post content still gets a canvas. wee-patch-1309.
	if ( ! root && document.body && ( ' ' + document.body.className + ' ' ).indexOf( ' wee-canvas-page ' ) !== -1 ) {
		root = document.createElement( 'div' );
		root.id = 'wee-canvas-root';
		root.className = 'wee-builder';
		var foot = document.querySelector( 'footer.wp-block-template-part, footer.site-footer, .wp-site-blocks > footer' );
		if ( foot && foot.parentNode ) {
			foot.parentNode.insertBefore( root, foot ); // wee-patch-1310.
		} else {
			document.body.appendChild( root );
		}
	}

	if ( ! root ) {
		return;
	}

	style.id = 'wee-canvas-css';
	( document.head || document.documentElement ).appendChild( style );

	function origin() {
		var l = window.location;
		return l.origin && l.origin !== 'null' ? l.origin : l.protocol + '//' + l.host;
	}

	function post( data ) {
		data.source = SOURCE;
		try {
			if ( window.parent && window.parent !== window ) {
				window.parent.postMessage( data, origin() );
			}
		} catch ( e ) {
			// The editor is gone or cross-origin: nothing to tell.
		}
	}

	function on( name, fn ) {
		( hooks[ name ] = hooks[ name ] || [] ).push( fn );
	}

	function emit( name, arg ) {
		var list = hooks[ name ] || [];
		var i;
		for ( i = 0; i < list.length; i++ ) {
			list[ i ]( arg );
		}
	}

	function hasClass( el, name ) {
		return ( ' ' + el.className + ' ' ).indexOf( ' ' + name + ' ' ) !== -1;
	}

	function addClass( el, name ) {
		if ( el.classList ) {
			el.classList.add( name );
		} else if ( ! hasClass( el, name ) ) {
			el.className += ' ' + name;
		}
	}

	function removeClass( el, name ) {
		if ( el.classList ) {
			el.classList.remove( name );
		} else {
			el.className = ( ' ' + el.className + ' ' ).replace( ' ' + name + ' ', ' ' ).replace( /^\s+|\s+$/g, '' );
		}
	}

	// Node by id without building a selector from the id (no escaping needed).
	function find( id ) {
		var all, i;
		if ( ! id ) {
			return null;
		}
		all = root.querySelectorAll( '[data-wee-id]' );
		for ( i = 0; i < all.length; i++ ) {
			if ( all[ i ].getAttribute( 'data-wee-id' ) === id ) {
				return all[ i ];
			}
		}
		return null;
	}

	// Whether el is part of the editor's own UI on the canvas (toolbars, buttons).
	// wee-patch-1386: the header or footer around the canvas, if the event is in one.
	function partOf( el ) {
		return el && el.closest ? el.closest( '[data-wee-part]' ) : null;
	}

	function isUi( el ) {
		while ( el && el.nodeType === 1 ) {
			if ( el.getAttribute( 'data-wee-ui' ) ) {
				return true;
			}
			el = el.parentNode;
		}
		return false;
	}

	// Innermost builder node at or above a target, inside the root.
	function nodeOf( target ) {
		var el = target;
		while ( el && el !== root && el.nodeType === 1 ) {
			if ( el.getAttribute( 'data-wee-id' ) ) {
				return el;
			}
			el = el.parentNode;
		}
		return null;
	}

	function idOf( target ) {
		var el = nodeOf( target );
		return el ? el.getAttribute( 'data-wee-id' ) : null;
	}

	function mark( name, ids ) {
		var old = root.querySelectorAll( '.' + name );
		var el;
		var i;
		for ( i = 0; i < old.length; i++ ) {
			removeClass( old[ i ], name );
		}
		for ( i = 0; i < ids.length; i++ ) {
			el = find( ids[ i ] );
			if ( el ) {
				addClass( el, name );
			}
		}
	}

	function selectionIds() {
		var ids = state.selectedIds.slice( 0 );
		if ( state.selected && ids.indexOf( state.selected ) === -1 ) {
			ids.push( state.selected );
		}
		return ids;
	}

	function paint() {
		mark( SELECTED, selectionIds() );
		mark( HOVER, state.hover ? [ state.hover ] : [] );
	}

	function applyContent( html, css ) {
		emit( 'beforecontent' );
		style.textContent = css ? String( css ) : '';
		root.innerHTML = html ? String( html ) : '';
		paint();
		emit( 'content' );
	}

	function rects() {
		var all = root.querySelectorAll( '[data-wee-id]' );
		var out = [];
		var r;
		var i;
		for ( i = 0; i < all.length; i++ ) {
			r = all[ i ].getBoundingClientRect();
			out.push( { id: all[ i ].getAttribute( 'data-wee-id' ), x: r.left, y: r.top, w: r.width, h: r.height } );
		}
		return out;
	}

	window.weeCanvas = {
		setContent: function ( html, css ) {
			if ( state.editing ) {
				state.pending = [ html, css ];
				return;
			}
			state.pending = null;
			applyContent( html, css );
		},
		setSelection: function ( id, ids ) {
			var list = [];
			var i;
			if ( ids && typeof ids.length === 'number' ) {
				for ( i = 0; i < ids.length; i++ ) {
					if ( ids[ i ] ) {
						list.push( String( ids[ i ] ) );
					}
				}
			}
			state.selected = id ? String( id ) : null;
			state.selectedIds = list;
			mark( SELECTED, selectionIds() );
			emit( 'selection' );
		},
		setHover: function ( id ) {
			state.hover = id ? String( id ) : null;
			mark( HOVER, state.hover ? [ state.hover ] : [] );
			emit( 'hover' );
		},
		configure: function ( options ) {
			var key;
			if ( options && typeof options === 'object' ) {
				for ( key in options ) {
					if ( Object.prototype.hasOwnProperty.call( options, key ) ) {
						config[ key ] = options[ key ];
					}
				}
			}
			emit( 'configure' );
		},
		getRects: rects,
		viewport: function () {
			var el = document.documentElement;
			return { w: window.innerWidth || el.clientWidth, h: window.innerHeight || el.clientHeight };
		},
		scrollBy: function ( dy ) {
			if ( typeof window.scrollBy === 'function' ) {
				window.scrollBy( 0, Number( dy ) || 0 );
			}
		},
		setDragging: function ( on ) {
			state.dragging = !! on;
			if ( state.dragging ) {
				addClass( document.body, 'wee-canvas-dragging' );
			} else {
				removeClass( document.body, 'wee-canvas-dragging' );
			}
			emit( 'dragging' );
		},
	};

	// Shared with the extension files (same page, loaded after this one).
	core = window.weeCanvasCore = {
		root: root,
		state: state,
		config: config,
		post: post,
		on: on,
		emit: emit,
		find: find,
		nodeOf: nodeOf,
		idOf: idOf,
		isUi: isUi,
		addClass: addClass,
		removeClass: removeClass,
		hasClass: hasClass,
		selectionIds: selectionIds,
		t: function ( key, fallback ) {
			var s = config.i18n && config.i18n[ key ];
			return typeof s === 'string' ? s : fallback;
		},
		// The inline editor holds content updates back while it edits.
		setEditing: function ( el ) {
			var pending = state.pending;
			state.editing = el || null;
			if ( ! state.editing && pending ) {
				state.pending = null;
				applyContent( pending[ 0 ], pending[ 1 ] );
			}
			emit( 'editing' );
		},
	};

	function reportHover( id ) {
		if ( id !== state.reported ) {
			state.reported = id;
			post( { type: 'hover', id: id } );
		}
	}

	function inEditing( target ) {
		return !! ( state.editing && target && ( target === state.editing || state.editing.contains( target ) ) );
	}

	// Clicks select; links, buttons and forms in the content never act.
	document.addEventListener(
		'click',
		function ( event ) {
			var data;
			var part = partOf( event.target ); // wee-patch-1386.
			if ( part ) {
				event.preventDefault();
				event.stopPropagation();
				post( { type: 'part', url: part.getAttribute( 'data-wee-url' ) } );
				return;
			}
			if ( isUi( event.target ) || inEditing( event.target ) ) {
				if ( inEditing( event.target ) ) {
					event.preventDefault();
				}
				return;
			}
			event.preventDefault();
			data = { type: 'select', id: idOf( event.target ) };
			if ( event.shiftKey || event.ctrlKey || event.metaKey ) {
				data.toggle = true;
			}
			post( data );
		},
		true
	);

	document.addEventListener(
		'submit',
		function ( event ) {
			event.preventDefault();
		},
		true
	);

	document.addEventListener( 'mouseover', function ( event ) {
		if ( state.dragging || isUi( event.target ) ) {
			return;
		}
		reportHover( partOf( event.target ) ? null : idOf( event.target ) );
	} );

	document.addEventListener( 'mouseout', function ( event ) {
		if ( ! event.relatedTarget && ! state.dragging ) {
			reportHover( null );
		}
	} );

	document.addEventListener( 'contextmenu', function ( event ) {
		if ( inEditing( event.target ) ) {
			return;
		}
		event.preventDefault();
		post( {
			type: 'contextmenu',
			id: idOf( event.target ),
			x: event.clientX,
			y: event.clientY,
		} );
	} );

	document.addEventListener( 'keydown', function ( event ) {
		var key = String( event.key || '' );
		var lower = key.toLowerCase();
		var mod = !! ( event.ctrlKey || event.metaKey );
		var forward;
		if ( state.editing || event.defaultPrevented ) {
			return;
		}
		if ( key === 'Enter' && ! mod && state.selected && config.editable && typeof window.weeCanvas.editText === 'function' ) {
			if ( window.weeCanvas.editText( state.selected ) ) {
				event.preventDefault();
				return;
			}
		}
		// Copy/cut/paste of nodes run right here, from the keydown, through the
		// editor's clipboard (same origin; Safari fires no copy/paste event
		// without an editable focus). Not handled (a text selection, paste with
		// an empty memory): the browser default and its clipboard event stay.
		if ( mod && ! event.altKey && ( lower === 'c' || lower === 'x' || lower === 'v' ) ) {
			if ( clipboardKey( event ) ) {
				event.preventDefault();
			}
			return;
		}
		forward = ( mod && MOD_KEYS[ lower ] ) ||
			( ! mod && ! event.altKey && PLAIN_KEYS[ key ] && key !== 'Enter' ) ||
			( event.altKey && ! mod && ALT_KEYS[ key ] );
		if ( forward ) {
			event.preventDefault();
			post( {
				type: 'keydown',
				key: key,
				ctrlKey: !! event.ctrlKey,
				metaKey: !! event.metaKey,
				shiftKey: !! event.shiftKey,
				altKey: !! event.altKey,
			} );
		}
	} );

	function clipboardKey( event ) {
		var cb = config.clipboard;
		if ( ! cb || typeof cb.handleKey !== 'function' ) {
			return false;
		}
		try {
			return !! cb.handleKey( event, window );
		} catch ( e ) {
			return false;
		}
	}

	// Copy, cut and paste of nodes (the editor's clipboard does the work).
	function clipboard( event ) {
		var cb = config.clipboard;
		if ( state.editing || ! cb || typeof cb.handleEvent !== 'function' ) {
			return;
		}
		try {
			cb.handleEvent( event, window );
		} catch ( e ) {
			// Leave the event to the browser.
		}
	}
	document.addEventListener( 'copy', clipboard );
	document.addEventListener( 'cut', clipboard );
	document.addEventListener( 'paste', clipboard );

	// Dragging content (images, links) out of the canvas is never wanted.
	document.addEventListener( 'dragstart', function ( event ) {
		event.preventDefault();
	} );

	if ( typeof window.addEventListener === 'function' ) {
		window.addEventListener( 'scroll', function () {
			emit( 'scroll' );
		} );
		window.addEventListener( 'resize', function () {
			emit( 'scroll' );
		} );
	}

	void core;
	post( { type: 'ready' } );
} )( window, document );
