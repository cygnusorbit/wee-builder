/**
 * Wee-Builder canvas extension: inline text editing. Plain ES5, loaded
 * after canvas.js on the canvas page only.
 *
 * Double-click (or Enter on the selected node, or editText( id ) from the
 * editor) on a node whose type is listed in configure({ editable }) makes
 * it contenteditable:
 *   editable = { heading: { field: 'text', mode: 'plain' },
 *                button:  { field: 'text', mode: 'plain' },
 *                text:    { field: 'html', mode: 'rich' } }
 * - plain: one line of text; Enter commits; paste inserts plain text.
 * - rich: a small toolbar (bold, italic, underline, link, clear); Enter or
 *   Shift+Enter inserts a line break; paste goes through
 *   configure({ sanitize }) (the editor's allow-list) or plain text.
 * Commit on blur, Ctrl/Cmd+Enter (and Enter for plain); Esc reverts.
 * Keys pressed while an IME composes text are left alone.
 *
 * Link (P5): the toolbar's Link button asks the editor for the address
 * (its own dialog, no window.prompt): up { type: 'inline', phase: 'link',
 * id, field, href, newTab, hasLink } with the link at the caret, if any;
 * editing stays open (blur does not commit) until the editor answers with
 * window.weeCanvas.applyLink( result ): { href, newTab } sets or creates the
 * link on the saved selection, { remove: true } unwraps the link, null
 * cancels; the selection is restored either way.
 *
 * Up: { source, type: 'inline', phase: 'start'|'commit'|'cancel'|'link',
 *       id, field, value (commit only: plain text or HTML) }.
 * Down: window.weeCanvas.editText( id ) -> true when editing started;
 *       window.weeCanvas.applyLink( result ) -> true when applied.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var core = window.weeCanvasCore;
	var edit = null;
	var bar = null;
	var composing = false;

	if ( ! core ) {
		return;
	}

	function settingsFor( node ) {
		var editable = core.config.editable || {};
		var type = node ? node.getAttribute( 'data-wee-type' ) : '';
		var cfg = type && Object.prototype.hasOwnProperty.call( editable, type ) ? editable[ type ] : null;
		if ( ! cfg || typeof cfg.field !== 'string' ) {
			return null;
		}
		// wee-patch-1350: what is typed here would be hidden by the dynamic value.
		var bound = ( node.getAttribute( 'data-wee-dynamic' ) || '' ).split( ' ' );
		return bound.indexOf( cfg.field ) === -1 ? cfg : null;
	}

	function exec( command, value ) {
		try {
			return document.execCommand( command, false, value === undefined ? null : value );
		} catch ( e ) {
			return false;
		}
	}

	function plain( text ) {
		return String( text || '' ).replace( /[\s ]+/g, ' ' ).replace( /^\s+|\s+$/g, '' );
	}

	function escapeHtml( text ) {
		return String( text || '' ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /\r\n?|\n/g, '<br>' );
	}

	function sanitize( html ) {
		var fn = core.config.sanitize;
		if ( typeof fn === 'function' ) {
			try {
				return String( fn( html ) );
			} catch ( e ) {
				return null;
			}
		}
		return null;
	}

	function placeCaretAtEnd( el ) {
		var range;
		var sel;
		if ( document.createRange && window.getSelection ) {
			range = document.createRange();
			range.selectNodeContents( el );
			range.collapse( false );
			sel = window.getSelection();
			sel.removeAllRanges();
			sel.addRange( range );
		}
	}

	function insertBreak() {
		var sel = window.getSelection ? window.getSelection() : null;
		var range;
		var br;
		if ( ! sel || ! sel.rangeCount ) {
			return;
		}
		range = sel.getRangeAt( 0 );
		range.deleteContents();
		br = document.createElement( 'br' );
		range.insertNode( br );
		// A trailing <br> needs a second one to show the new line.
		if ( ! br.nextSibling || ( br.nextSibling.nodeType === 3 && br.nextSibling.data === '' && ! br.nextSibling.nextSibling ) ) {
			br.parentNode.insertBefore( document.createElement( 'br' ), br.nextSibling );
		}
		range.setStartAfter( br );
		range.collapse( true );
		sel.removeAllRanges();
		sel.addRange( range );
	}

	function toolButton( command, text, title, styleName ) {
		var b = document.createElement( 'button' );
		b.type = 'button';
		b.className = 'wee-rtb__btn';
		b.setAttribute( 'data-wee-ui', '1' );
		b.setAttribute( 'data-command', command );
		b.setAttribute( 'title', title );
		b.setAttribute( 'aria-label', title );
		b.appendChild( document.createTextNode( text ) );
		if ( styleName ) {
			b.style[ styleName[ 0 ] ] = styleName[ 1 ];
		}
		return b;
	}

	// wee-patch-1304: font colour (button before Bold, as in Avada Live).
	var panel = null;

	// wee-patch-1311: what a toolbar panel in another file needs (canvas-fonts.js).
	core.inlineApi = {
		tools: {},
		// Runs change( node, range ) on the held selection; the panel stays open.
		apply: function ( change ) {
			var held;
			if ( ! edit || ! panel || ! edit.color ) {
				return;
			}
			held = edit.color.range;
			if ( ! held || held.collapsed || ! edit.node.contains( held.commonAncestorContainer ) ) {
				held = document.createRange();
				held.selectNodeContents( edit.node );
			}
			// wee-patch-1314: the focus stays in the panel, for the next field.
			edit.color.range = change( edit.node, held );
		},
		// The canvas was left with a panel open: keep what was set.
		commit: function () {
			if ( edit && panel && panel.getAttribute( 'data-tool' ) ) {
				closeColor( false );
				finish( 'commit' );
			}
		},
	};

	function openTool( name ) {
		var sel = window.getSelection ? window.getSelection() : null;
		var range = sel && sel.rangeCount ? sel.getRangeAt( 0 ).cloneRange() : null;
		if ( range && ! edit.node.contains( range.commonAncestorContainer ) ) {
			range = null;
		}
		edit.busy = true;
		edit.color = { range: range };
		panel = core.inlineApi.tools[ name ]( edit.node, range );
		panel.setAttribute( 'data-tool', name );
		// Using the panel takes the focus from the text; editing stays open.
		panel.addEventListener( 'mousedown', function () {
			edit.busy = true;
		} );
		bar.appendChild( panel );
	}

	function toHex( value ) {
		var v = String( value || '' ).replace( /^\s+|\s+$/g, '' );
		var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec( v );
		var n;
		if ( m ) {
			n = m[ 1 ].toLowerCase();
			return '#' + ( n.length === 3 ? n.replace( /./g, '$&$&' ) : n );
		}
		m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec( v );
		if ( ! m ) {
			return '';
		}
		return '#' + [ m[ 1 ], m[ 2 ], m[ 3 ] ].map( function ( c ) {
			return ( '0' + Math.min( 255, parseInt( c, 10 ) ).toString( 16 ) ).slice( -2 );
		} ).join( '' );
	}

	function swatch( hex ) {
		var dot = bar ? bar.querySelector( '.wee-rtb__swatch' ) : null;
		if ( dot && hex ) {
			dot.style.backgroundColor = hex;
		}
	}

	// wee-patch-1306: the colour of the text at the start of the selection (or at the caret).
	function colorAt( range ) {
		var at = edit.node;
		var walker;
		var last = false;
		if ( range && edit.node.contains( range.startContainer ) ) {
			at = range.startContainer;
			if ( at.nodeType === 1 && at.childNodes.length ) {
				last = ! at.childNodes[ range.startOffset ];
				at = last ? at.lastChild : at.childNodes[ range.startOffset ];
				while ( at.nodeType === 1 && at.firstChild ) {
					at = last ? at.lastChild : at.firstChild;
				}
			} else if ( at.nodeType === 3 && ! range.collapsed && range.startOffset >= at.nodeValue.length ) {
				// A selection that starts at the end of one text belongs to the next one.
				walker = document.createTreeWalker( edit.node, 4 );
				walker.currentNode = at;
				at = walker.nextNode() || at;
			}
		}
		at = at.nodeType === 1 ? at : at.parentNode;
		return toHex( window.getComputedStyle ? window.getComputedStyle( at ).color : '' );
	}

	function syncSwatch() {
		var sel = window.getSelection ? window.getSelection() : null;
		var range = sel && sel.rangeCount ? sel.getRangeAt( 0 ) : null;
		if ( edit && ! panel && range && edit.node.contains( range.startContainer ) ) {
			swatch( colorAt( range ) );
		}
	}

	document.addEventListener( 'selectionchange', syncSwatch );

	function withoutColor( el ) {
		return String( el.getAttribute( 'style' ) || '' ).split( ';' ).filter( function ( d ) {
			return d.replace( /\s/g, '' ) !== '' && ! /^\s*color\s*:/i.test( d );
		} );
	}

	// <font color> (execCommand) and rgb() become <span style="color:#rrggbb">, the saved form.
	function normaliseColors( node ) {
		var list = node.querySelectorAll( 'font[color]' );
		var span;
		var inner;
		var hex;
		var i;
		var j;
		for ( i = 0; i < list.length; i++ ) {
			span = document.createElement( 'span' );
			hex = toHex( list[ i ].getAttribute( 'color' ) );
			if ( hex ) {
				span.setAttribute( 'style', 'color:' + hex );
			}
			while ( list[ i ].firstChild ) {
				span.appendChild( list[ i ].firstChild );
			}
			list[ i ].parentNode.replaceChild( span, list[ i ] );
			// The new colour wins over colours set earlier inside it.
			inner = span.querySelectorAll( 'span[style]' );
			for ( j = 0; j < inner.length; j++ ) {
				inner[ j ].setAttribute( 'style', withoutColor( inner[ j ] ).join( ';' ) );
				if ( ! inner[ j ].getAttribute( 'style' ) ) {
					inner[ j ].removeAttribute( 'style' );
				}
			}
		}
		list = node.querySelectorAll( 'span[style]' );
		for ( i = 0; i < list.length; i++ ) {
			hex = toHex( list[ i ].style.color );
			if ( hex ) {
				// wee-patch-1311: the font settings of the span stay.
				list[ i ].setAttribute( 'style', withoutColor( list[ i ] ).concat( 'color:' + hex ).join( ';' ) );
			}
		}
	}

	function restoreSelection( range ) {
		var sel = window.getSelection ? window.getSelection() : null;
		if ( typeof edit.node.focus === 'function' ) {
			edit.node.focus();
		}
		if ( ! sel ) {
			return;
		}
		// Nothing selected: the whole text takes the colour.
		if ( ! range || range.collapsed ) {
			range = document.createRange();
			range.selectNodeContents( edit.node );
		}
		sel.removeAllRanges();
		sel.addRange( range );
	}

	function closeColor( back ) {
		var range;
		if ( ! panel ) {
			return;
		}
		range = edit && edit.color ? edit.color.range : null;
		if ( panel.parentNode ) {
			panel.parentNode.removeChild( panel );
		}
		panel = null;
		if ( edit ) {
			edit.color = null;
			edit.busy = false;
			if ( back && range ) {
				if ( typeof edit.node.focus === 'function' ) {
					edit.node.focus();
				}
				if ( window.getSelection ) {
					window.getSelection().removeAllRanges();
					window.getSelection().addRange( range );
				}
			}
		}
	}

	function applyColor( value ) {
		var hex = toHex( value );
		var range;
		if ( ! edit || ! panel || ! hex ) {
			return false;
		}
		range = edit.color.range;
		closeColor( false );
		restoreSelection( range );
		exec( 'foreColor', hex );
		normaliseColors( edit.node );
		swatch( hex );
		return true;
	}

	function colorControl( type, className, label ) {
		var el = document.createElement( type === 'button' ? 'button' : 'input' );
		el.setAttribute( 'type', type );
		el.className = className;
		el.setAttribute( 'title', label );
		el.setAttribute( 'aria-label', label );
		return el;
	}

	function openColor() {
		var sel = window.getSelection ? window.getSelection() : null;
		var range = sel && sel.rangeCount ? sel.getRangeAt( 0 ).cloneRange() : null;
		var at;
		var current;
		var picker;
		var hex;
		var apply;
		if ( range && ! edit.node.contains( range.commonAncestorContainer ) ) {
			range = null;
		}
		current = colorAt( range ) || '#000000';
		edit.busy = true;
		edit.color = { range: range };
		panel = document.createElement( 'div' );
		panel.className = 'wee-rtb__color';
		picker = colorControl( 'color', 'wee-rtb__picker', core.t( 'colorPick', 'Pick a colour' ) );
		picker.value = current;
		hex = colorControl( 'text', 'wee-rtb__hex', core.t( 'colorHex', 'Colour code' ) );
		hex.value = current;
		hex.setAttribute( 'maxlength', '7' );
		apply = colorControl( 'button', 'wee-rtb__btn', core.t( 'colorApply', 'Apply colour' ) );
		apply.appendChild( document.createTextNode( '✓' ) );
		apply.addEventListener( 'click', function () {
			applyColor( hex.value );
		} );
		picker.addEventListener( 'input', function () {
			hex.value = picker.value;
		} );
		picker.addEventListener( 'change', function () {
			applyColor( picker.value );
		} );
		panel.appendChild( picker );
		panel.appendChild( hex );
		panel.appendChild( apply );
		bar.appendChild( panel );
	}

	function showToolbar( node ) {
		var r = node.getBoundingClientRect();
		var sx = window.pageXOffset || document.documentElement.scrollLeft || 0;
		var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
		bar = document.createElement( 'div' );
		bar.className = 'wee-rtb';
		bar.setAttribute( 'data-wee-ui', '1' );
		bar.setAttribute( 'role', 'toolbar' );
		bar.setAttribute( 'aria-label', core.t( 'textToolbar', 'Text formatting' ) );
		if ( core.inlineApi.tools.font ) {
			bar.appendChild( toolButton( 'font', 'A', core.t( 'typography', 'Typography' ), [ 'fontFamily', 'Georgia, serif' ] ) );
		}
		var color = toolButton( 'color', '', core.t( 'color', 'Font color' ) );
		var dot = document.createElement( 'span' );
		dot.className = 'wee-rtb__swatch';
		dot.style.backgroundColor = toHex( window.getComputedStyle ? window.getComputedStyle( node ).color : '' ) || '#ffffff';
		color.appendChild( dot );
		bar.appendChild( color );
		bar.appendChild( toolButton( 'bold', 'B', core.t( 'bold', 'Bold' ), [ 'fontWeight', '700' ] ) );
		bar.appendChild( toolButton( 'italic', 'I', core.t( 'italic', 'Italic' ), [ 'fontStyle', 'italic' ] ) );
		bar.appendChild( toolButton( 'underline', 'U', core.t( 'underline', 'Underline' ), [ 'textDecoration', 'underline' ] ) );
		bar.appendChild( toolButton( 'link', core.t( 'linkShort', 'Link' ), core.t( 'link', 'Link' ) ) );
		bar.appendChild( toolButton( 'clear', core.t( 'clearShort', 'Clear' ), core.t( 'clear', 'Clear formatting' ) ) );
		bar.style.top = Math.max( 0, r.top - 36 ) + sy + 'px';
		bar.style.left = Math.max( 0, r.left ) + sx + 'px';
		document.body.appendChild( bar );
	}

	function hideToolbar() {
		if ( bar && bar.parentNode ) {
			bar.parentNode.removeChild( bar );
		}
		bar = null;
		panel = null;
	}

	function finish( phase ) {
		var e = edit;
		var value;
		if ( ! e ) {
			return;
		}
		edit = null;
		hideToolbar();
		if ( phase === 'commit' ) {
			value = e.cfg.mode === 'rich' ? sanitize( e.node.innerHTML ) : plain( e.node.textContent );
			if ( value === null ) {
				value = escapeHtml( plain( e.node.textContent ) );
			}
		} else {
			e.node.innerHTML = e.original;
		}
		e.node.removeAttribute( 'contenteditable' );
		e.node.removeAttribute( 'spellcheck' );
		core.removeClass( e.node, 'wee-canvas-editing' );
		e.node.removeEventListener( 'blur', onBlur );
		core.post(
			phase === 'commit'
				? { type: 'inline', phase: 'commit', id: e.id, field: e.cfg.field, value: value }
				: { type: 'inline', phase: 'cancel', id: e.id, field: e.cfg.field }
		);
		core.setEditing( null );
	}

	function onBlur() {
		// Toolbar buttons keep the focus (mousedown is prevented), so a blur
		// means the user left the text (unless the link dialog is open).
		if ( edit && ! edit.busy ) {
			finish( 'commit' );
		}
	}

	function start( node ) {
		var cfg = settingsFor( node );
		if ( ! cfg || edit ) {
			return false;
		}
		edit = { node: node, id: node.getAttribute( 'data-wee-id' ), cfg: cfg, original: node.innerHTML };
		core.setEditing( node );
		node.setAttribute( 'contenteditable', 'true' );
		node.setAttribute( 'spellcheck', 'true' );
		core.addClass( node, 'wee-canvas-editing' );
		exec( 'styleWithCSS', false );
		if ( cfg.mode === 'rich' ) {
			showToolbar( node );
		}
		if ( typeof node.focus === 'function' ) {
			node.focus();
		}
		placeCaretAtEnd( node );
		node.addEventListener( 'blur', onBlur );
		core.post( { type: 'inline', phase: 'start', id: edit.id, field: cfg.field } );
		return true;
	}

	window.weeCanvas.editText = function ( id ) {
		return start( core.find( id ) );
	};

	// The <a> around the caret/selection start inside the edited node, or null.
	function linkAt( range, node ) {
		var cur = range ? range.startContainer : null;
		while ( cur && cur !== node ) {
			if ( cur.nodeType === 1 && String( cur.nodeName ).toLowerCase() === 'a' ) {
				return cur;
			}
			cur = cur.parentNode;
		}
		return null;
	}

	function setLink( a, href, newTab ) {
		a.setAttribute( 'href', href );
		if ( newTab ) {
			a.setAttribute( 'target', '_blank' );
			a.setAttribute( 'rel', 'noopener noreferrer' );
		} else {
			a.removeAttribute( 'target' );
			a.removeAttribute( 'rel' );
		}
	}

	function unwrap( a ) {
		var parent = a.parentNode;
		while ( a.firstChild ) {
			parent.insertBefore( a.firstChild, a );
		}
		parent.removeChild( a );
	}

	function askLink() {
		var sel = window.getSelection ? window.getSelection() : null;
		var range = sel && sel.rangeCount ? sel.getRangeAt( 0 ).cloneRange() : null;
		var anchor;
		if ( range && ! edit.node.contains( range.commonAncestorContainer ) ) {
			range = null;
		}
		anchor = linkAt( range, edit.node );
		edit.busy = true;
		edit.link = { range: range, anchor: anchor };
		core.post( {
			type: 'inline',
			phase: 'link',
			id: edit.id,
			field: edit.cfg.field,
			href: anchor ? anchor.getAttribute( 'href' ) || '' : '',
			newTab: !! ( anchor && anchor.getAttribute( 'target' ) === '_blank' ),
			hasLink: !! anchor,
		} );
	}

	window.weeCanvas.applyLink = function ( result ) {
		var e = edit;
		var link = e ? e.link : null;
		var sel = window.getSelection ? window.getSelection() : null;
		var href;
		var a;
		var all;
		var i;
		if ( ! e || ! link ) {
			return false;
		}
		e.link = null;
		e.busy = false;
		if ( typeof e.node.focus === 'function' ) {
			e.node.focus();
		}
		if ( sel && link.range ) {
			sel.removeAllRanges();
			sel.addRange( link.range );
		}
		if ( ! result || typeof result !== 'object' ) {
			return true;
		}
		if ( result.remove ) {
			if ( link.anchor && e.node.contains( link.anchor ) ) {
				unwrap( link.anchor );
			}
			return true;
		}
		href = typeof result.href === 'string' ? result.href : '';
		if ( ! href ) {
			return true;
		}
		if ( link.anchor && e.node.contains( link.anchor ) ) {
			setLink( link.anchor, href, !! result.newTab );
		} else if ( link.range && ! link.range.collapsed ) {
			exec( 'createLink', href );
			all = e.node.getElementsByTagName( 'a' );
			for ( i = 0; i < all.length; i++ ) {
				if ( all[ i ].getAttribute( 'href' ) === href ) {
					setLink( all[ i ], href, !! result.newTab );
				}
			}
		} else {
			// Nothing selected: insert the address itself as the link text.
			a = document.createElement( 'a' );
			setLink( a, href, !! result.newTab );
			a.appendChild( document.createTextNode( href ) );
			if ( link.range ) {
				link.range.insertNode( a );
			} else {
				e.node.appendChild( a );
			}
			if ( sel && document.createRange ) {
				link.range = document.createRange();
				link.range.setStartAfter( a );
				link.range.collapse( true );
				sel.removeAllRanges();
				sel.addRange( link.range );
			}
		}
		return true;
	};

	document.addEventListener( 'dblclick', function ( event ) {
		var node;
		if ( edit || core.isUi( event.target ) ) {
			return;
		}
		node = core.nodeOf( event.target );
		if ( node && start( node ) ) {
			event.preventDefault();
		}
	} );

	document.addEventListener( 'compositionstart', function () {
		composing = true;
	} );
	document.addEventListener( 'compositionend', function () {
		composing = false;
	} );

	document.addEventListener(
		'keydown',
		function ( event ) {
			var mod;
			if ( ! edit ) {
				return;
			}
			// wee-patch-1304: keys typed in the colour panel.
			if ( panel && panel.contains( event.target ) ) {
				if ( event.key === 'Enter' && event.target.className === 'wee-rtb__hex' ) {
					event.preventDefault();
					applyColor( event.target.value );
				} else if ( event.key === 'Escape' ) {
					event.preventDefault();
					closeColor( true );
				}
				return;
			}
			if ( composing || event.isComposing || event.keyCode === 229 ) {
				return;
			}
			mod = !! ( event.ctrlKey || event.metaKey );
			if ( event.key === 'Escape' ) {
				event.preventDefault();
				finish( 'cancel' );
			} else if ( event.key === 'Enter' && ( mod || edit.cfg.mode !== 'rich' ) ) {
				event.preventDefault();
				finish( 'commit' );
			} else if ( event.key === 'Enter' ) {
				event.preventDefault();
				insertBreak();
			} else if ( mod && edit.cfg.mode !== 'rich' && /^[biu]$/i.test( String( event.key ) ) ) {
				// No formatting in plain text.
				event.preventDefault();
			}
		},
		true
	);

	document.addEventListener(
		'paste',
		function ( event ) {
			var data;
			var html;
			var text;
			var clean;
			if ( ! edit || ( panel && panel.contains( event.target ) ) ) {
				return;
			}
			event.preventDefault();
			data = event.clipboardData || window.clipboardData;
			if ( ! data ) {
				return;
			}
			text = data.getData( 'text/plain' ) || data.getData( 'Text' ) || '';
			if ( edit.cfg.mode === 'rich' ) {
				html = data.getData ? data.getData( 'text/html' ) : '';
				clean = html ? sanitize( html ) : null;
				exec( 'insertHTML', clean !== null && clean !== '' ? clean : escapeHtml( text ) );
			} else {
				exec( 'insertText', plain( text ) );
			}
		},
		true
	);

	document.addEventListener(
		'drop',
		function ( event ) {
			if ( edit ) {
				event.preventDefault();
			}
		},
		true
	);

	// Rich toolbar: mousedown keeps the focus and the selection in the text.
	document.addEventListener(
		'mousedown',
		function ( event ) {
			var t = event.target;
			var command;
			// wee-patch-1304: a press outside closes the colour panel (and ends editing outside the text).
			if ( edit && panel && bar && ! bar.contains( t ) ) {
				closeColor( false );
				if ( ! edit.node.contains( t ) ) {
					finish( 'commit' );
				}
				return;
			}
			while ( t && t.nodeType === 1 && ! t.getAttribute( 'data-command' ) ) {
				t = t.parentNode;
			}
			if ( ! edit || ! t || t.nodeType !== 1 || ! bar || ! bar.contains( t ) ) {
				return;
			}
			event.preventDefault();
			command = t.getAttribute( 'data-command' );
			if ( command === 'font' ) {
				if ( panel && panel.getAttribute( 'data-tool' ) === 'font' ) {
					closeColor( true );
				} else {
					closeColor( true );
					openTool( 'font' );
				}
				return;
			}
			if ( command === 'color' ) {
				if ( panel && ! panel.getAttribute( 'data-tool' ) ) {
					closeColor( true );
					return;
				}
				closeColor( true );
				if ( ! edit.busy ) {
					openColor();
				}
				return;
			}
			closeColor( true );
			if ( command === 'link' ) {
				// The editor's link dialog takes the focus; editing stays open.
				if ( ! edit.busy ) {
					askLink();
				}
			} else if ( command === 'clear' ) {
				exec( 'removeFormat' );
				exec( 'unlink' );
			} else {
				exec( command );
			}
			syncSwatch();
		},
		true
	);
} )( window, document );
