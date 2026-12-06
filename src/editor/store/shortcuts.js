/**
 * Keyboard shortcuts (also forwarded from the canvas as `keydown` messages):
 *
 *   Ctrl/Cmd+S            save (works while typing too)
 *   Ctrl/Cmd+Z            undo; Ctrl/Cmd+Shift+Z or Ctrl+Y redo
 *   Ctrl/Cmd+D            duplicate the selection
 *   Ctrl/Cmd+C / X / V    copy / cut / paste nodes, run from the keydown with
 *                         the in-memory clipboard (support/clipboard.js
 *                         handleKey; default prevented when handled)
 *   Delete, Backspace     remove the selection
 *   Alt+Up / Alt+Down     move the selected node within its parent
 *   Alt+Left / Alt+Right  select the parent / the first child
 *   Enter                 edit the selected heading/text/button on the page
 *                         (only when the focus is not on a control)
 *   Escape                deselect
 *
 * While the focus is in a text field or contenteditable, only save works
 * (fields keep their own undo, Delete and clipboard).
 */
import { undo, redo, select, move, duplicateMany, removeMany } from './actions';
import { siblingMove, parentId, firstChildId } from '../model/selection';

const isTyping = ( target ) => {
	if ( ! target || typeof target !== 'object' ) {
		return false;
	}
	const tag = String( target.tagName || '' ).toLowerCase();
	return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable === true;
};

// Focus on nothing in particular (Enter must not hijack buttons or links).
const isNeutral = ( target ) => {
	if ( ! target ) {
		return true;
	}
	const tag = String( target.tagName || '' ).toLowerCase();
	return tag === 'body' || tag === 'html' || tag === '';
};

/** Every selected id (primary included). */
export const selectionOf = ( state ) =>
	Array.isArray( state.selectedIds ) && state.selectedIds.length ? state.selectedIds : state.selectedId ? [ state.selectedId ] : [];

/**
 * The shortcut list for the "Keyboard shortcuts" popover.
 *
 * @param {Function} __ Translate function.
 * @return {Array<Array<string>>} [ keys, description ] pairs.
 */
export function shortcutList( __ ) {
	return [
		[ 'Ctrl/⌘ + S', __( 'Save', 'wee-builder' ) ],
		[ 'Ctrl/⌘ + Z', __( 'Undo', 'wee-builder' ) ],
		[ 'Ctrl/⌘ + Shift + Z, Ctrl + Y', __( 'Redo', 'wee-builder' ) ],
		[ 'Ctrl/⌘ + C', __( 'Copy', 'wee-builder' ) ],
		[ 'Ctrl/⌘ + X', __( 'Cut', 'wee-builder' ) ],
		[ 'Ctrl/⌘ + V', __( 'Paste', 'wee-builder' ) ],
		[ 'Ctrl/⌘ + D', __( 'Duplicate', 'wee-builder' ) ],
		[ 'Delete, Backspace', __( 'Delete', 'wee-builder' ) ],
		[ 'Alt + ↑ / ↓', __( 'Move up / down', 'wee-builder' ) ],
		[ 'Alt + ←', __( 'Select parent', 'wee-builder' ) ],
		[ 'Alt + →', __( 'Select first child', 'wee-builder' ) ],
		[ 'Shift/Ctrl/⌘ + click', __( 'Add to / remove from the selection', 'wee-builder' ) ],
		[ 'Double-click, Enter', __( 'Edit text on the page', 'wee-builder' ) ],
		[ 'Esc', __( 'Deselect / cancel text editing', 'wee-builder' ) ],
	];
}

/**
 * @param {Object}   options
 * @param {Object}   options.store       Store.
 * @param {Function} options.save        () => void.
 * @param {Object}   [options.clipboard] { handleKey( event, win ) } (support/clipboard.js).
 * @param {Function} [options.editText]  ( id ) => boolean: start inline editing.
 * @param {Object}   [options.win]       Window of the editor document (selection, navigator).
 * @return {Function} ( event ) => boolean (true when handled).
 */
export function createShortcutHandler( { store, save, clipboard, editText, win } ) {
	return function onKeyDown( event ) {
		const key = String( event.key || '' ).toLowerCase();
		const mod = !! ( event.ctrlKey || event.metaKey );
		const state = store.getState();
		const { selectedId, tree } = state;
		const ids = selectionOf( state );
		let handled = true;

		if ( mod && key === 's' ) {
			save();
		} else if ( isTyping( event.target ) ) {
			handled = false;
		} else if ( mod && key === 'z' ) {
			store.dispatch( event.shiftKey ? redo() : undo() );
		} else if ( mod && key === 'y' ) {
			store.dispatch( redo() );
		} else if ( mod && key === 'd' && ids.length ) {
			store.dispatch( duplicateMany( ids ) );
		} else if ( mod && ( key === 'c' || key === 'x' || key === 'v' ) && clipboard ) {
			// Handled from the keydown itself (P5): default prevented, so no
			// copy/paste event follows; left alone (text selection, paste with
			// an empty memory) the browser's own events take over.
			handled = !! clipboard.handleKey( event, win );
		} else if ( ! mod && ! event.altKey && ( key === 'delete' || key === 'backspace' ) && ids.length ) {
			store.dispatch( removeMany( ids ) );
		} else if ( event.altKey && ! mod && selectedId && ( key === 'arrowup' || key === 'arrowdown' ) ) {
			const m = siblingMove( tree, selectedId, key === 'arrowup' ? -1 : 1 );
			if ( m ) {
				store.dispatch( move( m.id, m.parentId, m.index ) );
			}
		} else if ( event.altKey && ! mod && selectedId && key === 'arrowleft' ) {
			const p = parentId( tree, selectedId );
			if ( p ) {
				store.dispatch( select( p ) );
			}
		} else if ( event.altKey && ! mod && selectedId && key === 'arrowright' ) {
			const c = firstChildId( tree, selectedId );
			if ( c ) {
				store.dispatch( select( c ) );
			}
		} else if ( key === 'enter' && ! mod && ! event.altKey && selectedId && editText && isNeutral( event.target ) && editText( selectedId ) ) {
			// Inline editing started on the canvas.
		} else if ( key === 'escape' && selectedId ) {
			store.dispatch( select( null ) );
		} else {
			handled = false;
		}

		if ( handled && typeof event.preventDefault === 'function' ) {
			event.preventDefault();
		}
		return handled;
	};
}
