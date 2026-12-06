/**
 * Where a click in the Elements panel puts a new element (P3 rules):
 *
 * - a selected column: the end of that column (a column type goes after it
 *   in its container);
 * - a selected container: the end of its LAST column; with no column, a new
 *   1/1 column holding the element is added (a column type goes at the end
 *   of the container; a container type goes after the selected container);
 * - a selected element: right after it in its parent;
 * - otherwise the nearest ancestor (or ancestor's parent) that may hold the
 *   type, and finally the end of the page in a new container with a 1/1
 *   column.
 *
 * Layout presets go after the selected top-level container (presetIndex).
 */
import { locate } from './tree';
import { ROOT, canContain } from './hierarchy';

const blank = ( element, children ) => {
	const node = {
		type: element.type,
		content: JSON.parse( JSON.stringify( element.defaults || {} ) ),
		style: {},
		advanced: { hideOn: [], cssId: '', cssClass: '' },
	};
	if ( Array.isArray( element.allowedChildren ) ) {
		node.children = children || [];
	}
	return node;
};

/**
 * A 1/1 column (optionally holding `children`).
 *
 * @param {Object}   elementMap type -> element.
 * @param {Object[]} [children] Child nodes.
 * @return {Object} Column node without id.
 */
export function blankColumn( elementMap, children ) {
	const col = blank( elementMap.column, children );
	col.content = { ...col.content, width: '1_1' };
	return col;
}

const kids = ( node ) => ( Array.isArray( node.children ) ? node.children : [] );

/**
 * A node to insert for `type`: the type string, or (when `wrap`) a fresh
 * 1/1 column holding a blank `type` node.
 *
 * @param {Object}  elementMap type -> element.
 * @param {string}  type       Element type.
 * @param {boolean} wrap       Wrap in a column.
 * @return {string|Object} Node argument for insert().
 */
function nodeArg( elementMap, type, wrap ) {
	return wrap ? blankColumn( elementMap, [ blank( elementMap[ type ] ) ] ) : type;
}

/**
 * The insert action arguments for a click on `type`, or null when the type
 * cannot be placed anywhere.
 *
 * @param {Object}      tree       Tree.
 * @param {string|null} selectedId Selected node id.
 * @param {Object}      elementMap type -> element.
 * @param {string}      type       Element type.
 * @return {{parentId: (string|null), index: number, node: (string|Object)}|null} Placement.
 */
export function placementFor( tree, selectedId, elementMap, type ) {
	if ( ! Object.prototype.hasOwnProperty.call( elementMap, type ) ) {
		return null;
	}
	const loc = locate( tree, selectedId );
	if ( loc ) {
		const sel = loc.node;
		if ( sel.type === 'container' && type === 'column' && canContain( elementMap, 'container', 'column' ) ) {
			return { parentId: sel.id, index: kids( sel ).length, node: type };
		}
		// A selected container: into its last column (or a new 1/1 column).
		if ( sel.type === 'container' && type !== 'container' && type !== 'column' && elementMap.column && canContain( elementMap, 'column', type ) ) {
			const columns = kids( sel ).filter( ( c ) => c.type === 'column' );
			const last = columns[ columns.length - 1 ];
			if ( last ) {
				return { parentId: last.id, index: kids( last ).length, node: type };
			}
			if ( canContain( elementMap, 'container', 'column' ) ) {
				return { parentId: sel.id, index: kids( sel ).length, node: nodeArg( elementMap, type, true ) };
			}
		}
		// A selected column: its end.
		if ( sel.type === 'column' && canContain( elementMap, 'column', type ) ) {
			return { parentId: sel.id, index: kids( sel ).length, node: type };
		}
		// Right after the selected node (or the nearest ancestor) in its parent.
		for ( let i = loc.path.length - 1; i >= 0; i-- ) {
			const node = loc.path[ i ];
			const parent = i > 0 ? loc.path[ i - 1 ] : null;
			if ( canContain( elementMap, parent ? parent.type : ROOT, type ) ) {
				const list = parent ? kids( parent ) : tree.root;
				return { parentId: parent ? parent.id : null, index: list.indexOf( node ) + 1, node: type };
			}
		}
	}
	const index = tree.root.length;
	if ( canContain( elementMap, ROOT, type ) ) {
		return { parentId: null, index, node: type };
	}
	const container = elementMap.container;
	const column = elementMap.column;
	if ( ! container || ! column || ! canContain( elementMap, 'container', 'column' ) ) {
		return null;
	}
	if ( type === 'column' ) {
		return { parentId: null, index, node: blank( container, [ blankColumn( elementMap ) ] ) };
	}
	if ( canContain( elementMap, 'column', type ) ) {
		return { parentId: null, index, node: blank( container, [ blankColumn( elementMap, [ blank( elementMap[ type ] ) ] ) ] ) };
	}
	return null;
}

/**
 * Root index for a layout preset: right after the selected node's top-level
 * container, or the end of the page.
 *
 * @param {Object}      tree       Tree.
 * @param {string|null} selectedId Selected id.
 * @return {number} Root index.
 */
export function presetIndex( tree, selectedId ) {
	const loc = locate( tree, selectedId );
	return loc ? tree.root.indexOf( loc.path[ 0 ] ) + 1 : tree.root.length;
}
