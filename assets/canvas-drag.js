/**
 * Wee-Builder canvas extension: dragging nodes by their toolbar handle and
 * resizing columns. Plain ES5 (Pointer Events, available in Chrome, Edge,
 * Firefox and Safari 13+), loaded after canvas.js on the canvas page only.
 *
 * Node drag: pointerdown on a [data-wee-drag] handle, then 4px of movement:
 *   Up: { type: 'dragstart', id, x, y }, { type: 'dragmove', x, y } ...,
 *       { type: 'dragend', x, y, cancelled } (Esc or pointercancel cancels).
 *   The editor works out the drop target from getRects() and draws it with
 *   setDropIndicator() (canvas-overlay.js).
 *
 * Column resize: a handle on the right edge of the hovered (else selected)
 * column. Dragging it sends
 *   Up: { type: 'resize', phase: 'move'|'end'|'cancel', id, deltaFraction }
 *   (deltaFraction = pointer distance / width of the row);
 *   Down: window.weeCanvas.setResizePreview( { widths: { id: 'n_d' }, label } | null )
 *   shows the snapped widths (inline flex-basis, until the next content
 *   update) and the fraction in a tooltip.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var core = window.weeCanvasCore;
	var THRESHOLD = 4;
	var drag = null;
	var resize = null;
	var handle = null;
	var tip = null;
	var previewed = [];

	if ( ! core ) {
		return;
	}

	function sx() {
		return window.pageXOffset || document.documentElement.scrollLeft || 0;
	}

	function sy() {
		return window.pageYOffset || document.documentElement.scrollTop || 0;
	}

	function closestAttr( el, name ) {
		while ( el && el.nodeType === 1 ) {
			if ( el.getAttribute( name ) ) {
				return el;
			}
			el = el.parentNode;
		}
		return null;
	}

	function capture( el, pointerId ) {
		try {
			if ( el && el.setPointerCapture ) {
				el.setPointerCapture( pointerId );
			}
		} catch ( e ) {
			// Not capturable (synthetic event): document listeners still work.
		}
	}

	function end( cancelled, event ) {
		var d = drag;
		drag = null;
		if ( d && d.started ) {
			core.post( { type: 'dragend', x: event ? event.clientX : d.x, y: event ? event.clientY : d.y, cancelled: !! cancelled } );
		}
		finishResize( cancelled ? 'cancel' : 'end', event );
	}

	function rowWidth( column ) {
		var row = column.parentNode;
		var cs;
		var w;
		if ( ! row || row.nodeType !== 1 ) {
			return 0;
		}
		w = row.getBoundingClientRect().width;
		cs = window.getComputedStyle ? window.getComputedStyle( row ) : null;
		if ( cs ) {
			w -= ( parseFloat( cs.paddingLeft ) || 0 ) + ( parseFloat( cs.paddingRight ) || 0 );
		}
		return w;
	}

	function finishResize( phase, event ) {
		var r = resize;
		if ( ! r ) {
			return;
		}
		resize = null;
		core.removeClass( document.body, 'wee-canvas-resizing' );
		core.post( { type: 'resize', phase: phase, id: r.id, deltaFraction: event ? ( event.clientX - r.x ) / r.width : 0 } );
		placeHandle();
	}

	document.addEventListener( 'pointerdown', function ( event ) {
		var h;
		var column;
		if ( event.button !== undefined && event.button !== 0 ) {
			return;
		}
		h = closestAttr( event.target, 'data-wee-drag' );
		if ( h ) {
			event.preventDefault();
			drag = { id: h.getAttribute( 'data-wee-drag' ), x: event.clientX, y: event.clientY, started: false };
			capture( h, event.pointerId );
			return;
		}
		h = closestAttr( event.target, 'data-wee-resize' );
		if ( h ) {
			column = core.find( h.getAttribute( 'data-wee-resize' ) );
			if ( ! column ) {
				return;
			}
			event.preventDefault();
			resize = { id: h.getAttribute( 'data-wee-resize' ), x: event.clientX, width: Math.max( 1, rowWidth( column ) ) };
			core.addClass( document.body, 'wee-canvas-resizing' );
			capture( h, event.pointerId );
		}
	} );

	document.addEventListener( 'pointermove', function ( event ) {
		if ( drag ) {
			if ( ! drag.started && Math.abs( event.clientX - drag.x ) + Math.abs( event.clientY - drag.y ) < THRESHOLD ) {
				return;
			}
			if ( ! drag.started ) {
				drag.started = true;
				core.post( { type: 'dragstart', id: drag.id, x: drag.x, y: drag.y } );
			}
			drag.lastX = event.clientX;
			drag.lastY = event.clientY;
			core.post( { type: 'dragmove', x: event.clientX, y: event.clientY } );
			event.preventDefault();
		} else if ( resize ) {
			core.post( { type: 'resize', phase: 'move', id: resize.id, deltaFraction: ( event.clientX - resize.x ) / resize.width } );
			event.preventDefault();
		}
	} );

	document.addEventListener( 'pointerup', function ( event ) {
		if ( drag || resize ) {
			end( false, event );
		}
	} );

	document.addEventListener( 'pointercancel', function ( event ) {
		if ( drag || resize ) {
			end( true, event );
		}
	} );

	document.addEventListener(
		'keydown',
		function ( event ) {
			if ( ( drag || resize ) && event.key === 'Escape' ) {
				event.preventDefault();
				event.stopPropagation();
				end( true, null );
			}
		},
		true
	);

	// The resize handle and its tooltip.
	function overlay() {
		return document.getElementById( 'wee-canvas-overlay' ) || document.body;
	}

	function removeHandle() {
		if ( handle && handle.parentNode ) {
			handle.parentNode.removeChild( handle );
		}
		handle = null;
	}

	function placeHandle() {
		var s = core.state;
		var id = s.hover || s.selected;
		var node = id ? core.find( id ) : null;
		var r;
		if ( resize ) {
			return;
		}
		if ( s.dragging || s.editing || ! node || node.getAttribute( 'data-wee-type' ) !== 'column' ) {
			removeHandle();
			return;
		}
		if ( ! handle ) {
			handle = document.createElement( 'div' );
			handle.className = 'wee-resize';
			handle.setAttribute( 'data-wee-ui', '1' );
			handle.setAttribute( 'title', core.t( 'resize', 'Drag to resize the column' ) );
			overlay().appendChild( handle );
		}
		handle.setAttribute( 'data-wee-resize', id );
		r = node.getBoundingClientRect();
		handle.style.left = r.left + r.width - 5 + sx() + 'px';
		handle.style.top = r.top + sy() + 'px';
		handle.style.height = r.height + 'px';
	}

	function clearPreview() {
		var i;
		for ( i = 0; i < previewed.length; i++ ) {
			previewed[ i ].style.flex = '';
			previewed[ i ].style.webkitFlex = '';
			previewed[ i ].style.maxWidth = '';
		}
		previewed = [];
		if ( tip && tip.parentNode ) {
			tip.parentNode.removeChild( tip );
		}
		tip = null;
	}

	window.weeCanvas.setResizePreview = function ( preview ) {
		var id;
		var column;
		var m;
		var f;
		var gap;
		var basis;
		var r;
		clearPreview();
		if ( ! preview || typeof preview !== 'object' || ! preview.widths ) {
			return;
		}
		for ( id in preview.widths ) {
			if ( ! Object.prototype.hasOwnProperty.call( preview.widths, id ) ) {
				continue;
			}
			column = core.find( id );
			m = /^(\d+)_(\d+)$/.exec( String( preview.widths[ id ] ) );
			if ( ! column || ! m ) {
				continue;
			}
			f = Number( m[ 1 ] ) / Number( m[ 2 ] );
			gap = window.getComputedStyle ? parseFloat( window.getComputedStyle( column.parentNode ).columnGap ) || 0 : 0;
			basis = 'calc(' + ( f * 100 ) + '% - ' + ( gap * ( 1 - f ) ) + 'px)';
			column.style.webkitFlex = '0 0 ' + basis;
			column.style.flex = '0 0 ' + basis;
			column.style.maxWidth = 'none';
			previewed.push( column );
		}
		column = core.find( preview.anchor || '' );
		if ( column && preview.label ) {
			r = column.getBoundingClientRect();
			tip = document.createElement( 'div' );
			tip.className = 'wee-resize-tip';
			tip.setAttribute( 'data-wee-ui', '1' );
			tip.appendChild( document.createTextNode( String( preview.label ) ) );
			tip.style.left = r.left + r.width + sx() + 'px';
			tip.style.top = r.top + sy() + 8 + 'px';
			overlay().appendChild( tip );
		}
		placeHandle();
	};

	core.on( 'content', function () {
		previewed = [];
		if ( tip && tip.parentNode ) {
			tip.parentNode.removeChild( tip );
		}
		tip = null;
		removeHandle();
		placeHandle();
	} );
	core.on( 'hover', placeHandle );
	core.on( 'selection', placeHandle );
	core.on( 'scroll', placeHandle );
	core.on( 'dragging', placeHandle );
	core.on( 'editing', placeHandle );

	/* wee-patch-1297: a corner handle on the selected element sets its Max width. */
	var size = null;
	var grip = null;
	var sizeTip = null;

	function removeGrip() {
		if ( grip && grip.parentNode ) {
			grip.parentNode.removeChild( grip );
		}
		grip = null;
	}

	function removeSizeTip() {
		if ( sizeTip && sizeTip.parentNode ) {
			sizeTip.parentNode.removeChild( sizeTip );
		}
		sizeTip = null;
	}

	function placeGrip() {
		var s = core.state;
		var node = s.selected ? core.find( s.selected ) : null;
		var type = node ? node.getAttribute( 'data-wee-type' ) : null;
		var r;
		if ( s.dragging || s.editing || ! node || type === 'column' ) {
			removeGrip();
			return;
		}
		if ( ! grip ) {
			grip = document.createElement( 'div' );
			grip.className = 'wee-sizer';
			grip.setAttribute( 'data-wee-ui', '1' );
			grip.setAttribute( 'title', core.t( 'size', 'Drag to set the max width. Double-click to reset.' ) );
			overlay().appendChild( grip );
		}
		grip.setAttribute( 'data-wee-size', s.selected );
		r = node.getBoundingClientRect();
		grip.style.left = r.left + r.width - 14 + sx() + 'px'; // wee-patch-1373: inside the corner.
		grip.style.top = r.top + r.height - 14 + sy() + 'px';
	}

	function innerWidth( el ) {
		var cs = window.getComputedStyle( el );
		return el.getBoundingClientRect().width - ( parseFloat( cs.paddingLeft ) || 0 ) - ( parseFloat( cs.paddingRight ) || 0 );
	}

	function startSize( id, event ) {
		var node = core.find( id );
		var parent = node && node.parentNode;
		var r;
		var p;
		if ( ! parent || parent.nodeType !== 1 ) {
			return false;
		}
		r = node.getBoundingClientRect();
		p = parent.getBoundingClientRect();
		size = {
			id: id,
			node: node,
			x: event.clientX,
			from: r.width,
			max: Math.max( 40, innerWidth( parent ) ),
			// A centred box grows on both sides, so it needs twice the pointer distance to follow it.
			factor: Math.abs( ( r.left - p.left ) - ( p.right - r.right ) ) < 2 && p.width - r.width > 1 ? 2 : 1,
			before: node.style.maxWidth,
			width: null
		};
		return true;
	}

	function moveSize( event ) {
		var r;
		var w = Math.round( size.from + ( event.clientX - size.x ) * size.factor );
		w = Math.max( 40, Math.min( Math.round( size.max ), w ) );
		size.width = w;
		size.node.style.maxWidth = w + 'px';
		if ( ! sizeTip ) {
			sizeTip = document.createElement( 'div' );
			sizeTip.className = 'wee-resize-tip';
			sizeTip.setAttribute( 'data-wee-ui', '1' );
			overlay().appendChild( sizeTip );
		}
		sizeTip.textContent = w + 'px';
		r = size.node.getBoundingClientRect();
		sizeTip.style.left = r.left + r.width / 2 + sx() + 'px';
		sizeTip.style.top = r.top + r.height + 10 + sy() + 'px';
		placeGrip();
	}

	function finishSize( cancelled ) {
		var z = size;
		if ( ! z ) {
			return;
		}
		size = null;
		core.removeClass( document.body, 'wee-canvas-sizing' );
		removeSizeTip();
		if ( cancelled || z.width === null ) {
			z.node.style.maxWidth = z.before;
		} else {
			core.post( { type: 'resize', phase: 'end', id: z.id, maxWidth: z.width } );
		}
		placeGrip();
	}

	document.addEventListener( 'pointerdown', function ( event ) {
		var h = closestAttr( event.target, 'data-wee-size' );
		if ( ! h || ( event.button !== undefined && event.button !== 0 ) ) {
			return;
		}
		event.preventDefault();
		if ( startSize( h.getAttribute( 'data-wee-size' ), event ) ) {
			core.addClass( document.body, 'wee-canvas-sizing' );
			capture( h, event.pointerId );
		}
	} );
	document.addEventListener( 'pointermove', function ( event ) {
		if ( size && ( size.width !== null || Math.abs( event.clientX - size.x ) >= THRESHOLD ) ) {
			moveSize( event );
			event.preventDefault();
		}
	} );
	document.addEventListener( 'pointerup', function () {
		finishSize( false );
	} );
	document.addEventListener( 'pointercancel', function () {
		finishSize( true );
	} );
	document.addEventListener( 'keydown', function ( event ) {
		if ( size && event.key === 'Escape' ) {
			event.preventDefault();
			event.stopPropagation();
			finishSize( true );
		}
	}, true );
	document.addEventListener( 'dblclick', function ( event ) {
		var h = closestAttr( event.target, 'data-wee-size' );
		var node;
		if ( ! h ) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		node = core.find( h.getAttribute( 'data-wee-size' ) );
		if ( node ) {
			node.style.maxWidth = '';
		}
		core.post( { type: 'resize', phase: 'end', id: h.getAttribute( 'data-wee-size' ), maxWidth: null } );
	}, true );

	core.on( 'content', function () {
		removeSizeTip();
		removeGrip();
		placeGrip();
	} );
	core.on( 'selection', placeGrip );
	core.on( 'scroll', placeGrip );
	core.on( 'dragging', placeGrip );
	core.on( 'editing', placeGrip );
	if ( window.addEventListener ) {
		window.addEventListener( 'resize', placeGrip );
	}
} )( window, document );
