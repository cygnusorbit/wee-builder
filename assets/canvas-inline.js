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
		return cfg && typeof cfg.field === 'string' ? cfg : null;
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

	function showToolbar( node ) {
		var r = node.getBoundingClientRect();
		var sx = window.pageXOffset || document.documentElement.scrollLeft || 0;
		var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
		bar = document.createElement( 'div' );
		bar.className = 'wee-rtb';
		bar.setAttribute( 'data-wee-ui', '1' );
		bar.setAttribute( 'role', 'toolbar' );
		bar.setAttribute( 'aria-label', core.t( 'textToolbar', 'Text formatting' ) );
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
			if ( ! edit ) {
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
			while ( t && t.nodeType === 1 && ! t.getAttribute( 'data-command' ) ) {
				t = t.parentNode;
			}
			if ( ! edit || ! t || t.nodeType !== 1 || ! bar || ! bar.contains( t ) ) {
				return;
			}
			event.preventDefault();
			command = t.getAttribute( 'data-command' );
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
		},
		true
	);
} )( window, document );
