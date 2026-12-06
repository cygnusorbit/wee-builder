/**
 * Node clipboard: copy, cut and paste of the selected nodes as JSON
 * (model/clipboardTree.js), kept in memory and, when the browser allows,
 * in the system clipboard too, so nodes can move between editor tabs.
 *
 * - Keyboard (P5, the main path): handleKey( keydown, win ) runs
 *   Ctrl/Cmd+C, X and V straight from the keydown, in every browser, with
 *   the in-memory clipboard as the source of truth (Safari fires no
 *   copy/paste event when nothing editable is focused, so events cannot be
 *   relied on). Copy/cut also write the system clipboard when
 *   navigator.clipboard allows it (best effort, for other tabs). Paste uses
 *   memory; with nothing in memory the key is left to the browser, so its
 *   paste event (Chrome, Firefox, Edge) can bring nodes from another tab,
 *   and when no event comes within FALLBACK_MS navigator.clipboard.readText()
 *   is tried (best effort). Keys in text fields, inline text editing and
 *   real text selections (copy/cut) keep the browser's own behaviour. The
 *   editor calls handleKey from its keydown listener; the canvas script
 *   calls it synchronously from the canvas keydown (same origin).
 * - The browser's copy/cut/paste events (Edit menu, or a key the keyboard
 *   path left alone): handleEvent( event ) fills or reads
 *   event.clipboardData. The editor listens on its document; the canvas
 *   script calls the same function for events inside the iframe.
 * - The context menu uses copyToSystem() (navigator.clipboard.writeText,
 *   when available) and pasteFromMenu(): memory first, then
 *   navigator.clipboard.readText() when available.
 */
import { __ } from '@wordpress/i18n';
import { removeMany, insertMany, toast } from '../store/actions';
import { serializeNodes, parseClipboard, pasteTarget } from '../model/clipboardTree';

export const FALLBACK_MS = 80;

const KEY_KINDS = { c: 'copy', x: 'cut', v: 'paste' };

const selectionOf = ( s ) => ( s.selectedIds && s.selectedIds.length ? s.selectedIds : s.selectedId ? [ s.selectedId ] : [] );

const isTyping = ( target ) => {
	const tag = target && target.tagName ? String( target.tagName ).toLowerCase() : '';
	return tag === 'input' || tag === 'textarea' || tag === 'select' || !! ( target && target.isContentEditable );
};

/**
 * @param {Object}   options
 * @param {Object}   options.store        Store.
 * @param {Object}   options.elementMap   type -> element.
 * @param {Object}   [options.nav]        navigator (for navigator.clipboard).
 * @param {Function} [options.setTimeout] Timer (tests).
 * @param {Function} [options.clearTimeout] Timer (tests).
 * @return {Object} Clipboard controller.
 */
export function createClipboard( { store, elementMap, nav, setTimeout: setT, clearTimeout: clearT } ) {
	const navigatorRef = nav || ( typeof navigator !== 'undefined' ? navigator : null );
	// The window where the key was pressed (canvas or editor) owns the user activation.
	const navFor = ( win ) => nav || ( win && win.navigator ) || navigatorRef;
	const later = setT || ( ( fn, ms ) => setTimeout( fn, ms ) );
	const cancel = clearT || ( ( t ) => clearTimeout( t ) );
	let memory = null;
	let armed = null;

	const disarm = () => {
		if ( armed ) {
			cancel( armed.timer );
			armed = null;
		}
	};

	/** Serialise the selection into memory; returns the text or null. */
	const copy = () => {
		const s = store.getState();
		const text = serializeNodes( s.tree, selectionOf( s ) );
		if ( text ) {
			memory = text;
		}
		return text;
	};

	const cut = () => {
		const text = copy();
		if ( text ) {
			store.dispatch( removeMany( selectionOf( store.getState() ) ) );
		}
		return text;
	};

	/** Paste clipboard text when it is ours, otherwise the memory. */
	const paste = ( text ) => {
		disarm();
		const nodes = parseClipboard( text ) || parseClipboard( memory );
		if ( ! nodes ) {
			return false;
		}
		const s = store.getState();
		const target = pasteTarget( s.tree, s.selectedId, elementMap, nodes );
		const before = s.tree;
		if ( target ) {
			store.dispatch( insertMany( target.parentId, target.index, target.nodes ) );
		}
		if ( ! target || store.getState().tree === before ) {
			store.dispatch( toast( __( 'The copied elements cannot be pasted here.', 'wee-builder' ), 'error' ) );
			return false;
		}
		return true;
	};

	const copyToSystem = ( text, win ) => {
		const n = navFor( win );
		try {
			if ( text && n && n.clipboard && typeof n.clipboard.writeText === 'function' ) {
				const done = n.clipboard.writeText( text );
				if ( done && typeof done.catch === 'function' ) {
					done.catch( () => {} );
				}
			}
		} catch ( e ) {
			// Memory still has it.
		}
	};

	const selectedText = ( win ) => {
		const w = win || ( typeof window !== 'undefined' ? window : null );
		try {
			return w && w.getSelection ? String( w.getSelection() ) : '';
		} catch ( e ) {
			return '';
		}
	};

	/** Paste from the system clipboard after FALLBACK_MS unless a paste event came. */
	const armSystemPaste = ( win ) => {
		disarm();
		const n = navFor( win );
		if ( ! n || ! n.clipboard || typeof n.clipboard.readText !== 'function' ) {
			return;
		}
		const timer = later( () => {
			armed = null;
			try {
				n.clipboard.readText().then(
					( text ) => parseClipboard( text ) && paste( text ),
					() => {}
				);
			} catch ( e ) {
				// Not allowed here: the context menu Paste still works.
			}
		}, FALLBACK_MS );
		armed = { kind: 'paste', timer };
	};

	return {
		copy,
		cut,
		paste,
		hasContent: () => !! memory,

		/**
		 * Ctrl/Cmd+C, X or V from a keydown (editor or canvas). Returns true
		 * when handled: the caller then prevents the default, so no copy/paste
		 * event follows (and nothing runs twice).
		 *
		 * @param {Object} event Keydown (key, ctrlKey, metaKey, altKey, target).
		 * @param {Object} [win] Window of the event (selection, navigator).
		 * @return {boolean} Handled.
		 */
		handleKey( event, win ) {
			const kind = event ? KEY_KINDS[ String( event.key || '' ).toLowerCase() ] : null;
			if ( ! kind || ! ( event.ctrlKey || event.metaKey ) || event.altKey || isTyping( event.target ) ) {
				return false;
			}
			if ( kind !== 'paste' ) {
				if ( selectedText( win ) ) {
					return false;
				}
				disarm();
				const text = kind === 'cut' ? cut() : copy();
				if ( ! text ) {
					return false;
				}
				copyToSystem( text, win );
				return true;
			}
			if ( memory ) {
				paste( null );
				return true;
			}
			armSystemPaste( win );
			return false;
		},

		/**
		 * A copy/cut/paste DOM event. Returns true when handled (default
		 * prevented); text fields and real text selections are left alone.
		 *
		 * @param {Event} event Clipboard event.
		 * @param {Object} [win] Window of the event (for getSelection).
		 * @return {boolean} Handled.
		 */
		handleEvent( event, win ) {
			if ( ! event || isTyping( event.target ) ) {
				return false;
			}
			if ( event.type !== 'paste' && selectedText( win ) ) {
				return false;
			}
			const data = event.clipboardData;
			if ( event.type === 'paste' ) {
				const text = data ? data.getData( 'text/plain' ) : null;
				if ( ! parseClipboard( text ) && ! memory ) {
					disarm();
					return false;
				}
				event.preventDefault();
				paste( text );
				return true;
			}
			disarm();
			const text = event.type === 'cut' ? cut() : copy();
			if ( ! text ) {
				return false;
			}
			if ( data ) {
				data.setData( 'text/plain', text );
			}
			event.preventDefault();
			return true;
		},

		/** Context menu Copy. */
		copyFromMenu() {
			const text = copy();
			copyToSystem( text );
			return !! text;
		},

		/** Context menu Paste: memory first, then the system clipboard. */
		pasteFromMenu() {
			if ( memory ) {
				return Promise.resolve( paste( memory ) );
			}
			// Safari may refuse readText() (no permission prompt) and the clipboard
			// may hold other content: say so instead of doing nothing.
			const nothing = () => {
				store.dispatch( toast( __( 'Nothing to paste. Copy elements here first, or paste from another tab with the Edit menu (Edit > Paste).', 'wee-builder' ), 'info' ) );
				return false;
			};
			const cb = navigatorRef && navigatorRef.clipboard;
			if ( ! cb || typeof cb.readText !== 'function' ) {
				return Promise.resolve( nothing() );
			}
			try {
				return cb.readText().then( ( text ) => ( parseClipboard( text ) ? paste( text ) : nothing() ), () => nothing() );
			} catch ( e ) {
				return Promise.resolve( nothing() );
			}
		},

		destroy: disarm,
	};
}
