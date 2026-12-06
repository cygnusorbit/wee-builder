/**
 * Copy/paste of nodes as JSON: `{ "weeBuilder": 1, "nodes": [ ... ] }`.
 * Pasted nodes lose their ids (the reducer gives fresh ones) and are checked
 * against the hierarchy before anything is inserted.
 */
import { locate } from './tree';
import { ROOT, canContain, subtreeAllowed } from './hierarchy';
import { topLevelIds } from './selection';
import { blankColumn } from './placement';

export const CLIPBOARD_MARK = 'weeBuilder';
const MAX_LENGTH = 2 * 1024 * 1024;

const isObj = ( v ) => v && typeof v === 'object' && ! Array.isArray( v );

/**
 * @param {Object}   tree Tree.
 * @param {string[]} ids  Selected ids.
 * @return {string|null} Clipboard JSON, or null when nothing is selected.
 */
export function serializeNodes( tree, ids ) {
	const nodes = topLevelIds( tree, ids ).map( ( id ) => locate( tree, id ).node );
	return nodes.length ? JSON.stringify( { [ CLIPBOARD_MARK ]: 1, nodes } ) : null;
}

/** Deep copy without ids and with the node shape the reducer expects. */
function strip( node ) {
	if ( ! isObj( node ) || typeof node.type !== 'string' ) {
		return null;
	}
	const out = {
		type: node.type,
		content: isObj( node.content ) ? JSON.parse( JSON.stringify( node.content ) ) : {},
		style: isObj( node.style ) ? JSON.parse( JSON.stringify( node.style ) ) : {},
		advanced: isObj( node.advanced ) ? JSON.parse( JSON.stringify( node.advanced ) ) : { hideOn: [], cssId: '', cssClass: '' },
	};
	if ( Array.isArray( node.children ) ) {
		out.children = node.children.map( strip ).filter( Boolean );
	}
	return out;
}

/**
 * @param {*} text Clipboard text.
 * @return {Object[]|null} Nodes without ids, or null when it is not ours.
 */
export function parseClipboard( text ) {
	if ( typeof text !== 'string' || text.length > MAX_LENGTH || text.indexOf( CLIPBOARD_MARK ) === -1 ) {
		return null;
	}
	let data;
	try {
		data = JSON.parse( text );
	} catch ( e ) {
		return null;
	}
	if ( ! isObj( data ) || data[ CLIPBOARD_MARK ] !== 1 || ! Array.isArray( data.nodes ) ) {
		return null;
	}
	const nodes = data.nodes.map( strip ).filter( Boolean );
	return nodes.length ? nodes : null;
}

/**
 * Where pasted nodes go: after the selected node in its parent; else into
 * the selected node (a container: its last column); else after the nearest
 * ancestor that fits; else the end of the page (elements wrapped in a new
 * container with a 1/1 column). Null when they fit nowhere.
 *
 * @param {Object}      tree       Tree.
 * @param {string|null} selectedId Selected id.
 * @param {Object}      elementMap type -> element.
 * @param {Object[]}    nodes      Nodes (from parseClipboard).
 * @return {{parentId: (string|null), index: number, nodes: Object[]}|null} Target.
 */
export function pasteTarget( tree, selectedId, elementMap, nodes ) {
	if ( ! Array.isArray( nodes ) || ! nodes.length ) {
		return null;
	}
	const fits = ( parentType ) => nodes.every( ( n ) => subtreeAllowed( elementMap, parentType, n ) );
	const loc = locate( tree, selectedId );
	if ( loc ) {
		const sel = loc.node;
		const kids = Array.isArray( sel.children ) ? sel.children : null;
		if ( fits( loc.parent ? loc.parent.type : ROOT ) ) {
			return { parentId: loc.parent ? loc.parent.id : null, index: loc.index + 1, nodes };
		}
		if ( kids && fits( sel.type ) ) {
			return { parentId: sel.id, index: kids.length, nodes };
		}
		if ( sel.type === 'container' && kids ) {
			const columns = kids.filter( ( c ) => c.type === 'column' );
			const last = columns[ columns.length - 1 ];
			if ( last && fits( 'column' ) ) {
				return { parentId: last.id, index: last.children.length, nodes };
			}
		}
		for ( let i = loc.path.length - 2; i >= 0; i-- ) {
			const parent = i > 0 ? loc.path[ i - 1 ] : null;
			if ( fits( parent ? parent.type : ROOT ) ) {
				const list = parent ? parent.children : tree.root;
				return { parentId: parent ? parent.id : null, index: list.indexOf( loc.path[ i ] ) + 1, nodes };
			}
		}
	}
	if ( fits( ROOT ) ) {
		return { parentId: null, index: tree.root.length, nodes };
	}
	if ( elementMap.container && elementMap.column && canContain( elementMap, ROOT, 'container' ) ) {
		const container = ( children ) => ( {
			type: 'container',
			content: JSON.parse( JSON.stringify( elementMap.container.defaults || {} ) ),
			style: {},
			advanced: { hideOn: [], cssId: '', cssClass: '' },
			children,
		} );
		if ( fits( 'container' ) ) {
			return { parentId: null, index: tree.root.length, nodes: [ container( nodes ) ] };
		}
		if ( canContain( elementMap, 'container', 'column' ) && fits( 'column' ) ) {
			return { parentId: null, index: tree.root.length, nodes: [ container( [ blankColumn( elementMap, nodes ) ] ) ] };
		}
	}
	return null;
}
