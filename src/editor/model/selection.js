/**
 * Pure helpers for selections of several nodes and keyboard moves.
 */
import { locate, flatten } from './tree';

/**
 * The ids in document order, without ids whose ancestor is also listed and
 * without unknown ids.
 *
 * @param {Object}   tree Tree.
 * @param {string[]} ids  Ids.
 * @return {string[]} Top-level ids.
 */
export function topLevelIds( tree, ids ) {
	const set = new Set( Array.isArray( ids ) ? ids : [] );
	const out = [];
	flatten( tree ).forEach( ( { node } ) => {
		if ( ! set.has( node.id ) ) {
			return;
		}
		const loc = locate( tree, node.id );
		if ( ! loc.path.slice( 0, -1 ).some( ( n ) => set.has( n.id ) ) ) {
			out.push( node.id );
		}
	} );
	return out;
}

/**
 * Whether every id has the same parent (null = root).
 *
 * @param {Object}   tree Tree.
 * @param {string[]} ids  Ids.
 * @return {boolean} Same parent.
 */
export function sameParent( tree, ids ) {
	const parents = new Set(
		ids.map( ( id ) => {
			const loc = locate( tree, id );
			return loc ? ( loc.parent ? loc.parent.id : '#root' ) : '#missing';
		} )
	);
	return parents.size === 1 && ! parents.has( '#missing' );
}

/**
 * move() arguments for Alt+Up / Alt+Down (within the parent), or null at
 * the edge. Indexes use move()'s "before removal" rule.
 *
 * @param {Object} tree Tree.
 * @param {string} id   Node id.
 * @param {number} dir  -1 up, +1 down.
 * @return {{id: string, parentId: (string|null), index: number}|null} Move.
 */
export function siblingMove( tree, id, dir ) {
	const loc = locate( tree, id );
	if ( ! loc ) {
		return null;
	}
	const target = dir < 0 ? loc.index - 1 : loc.index + 2;
	if ( target < 0 || ( dir > 0 && loc.index >= loc.list.length - 1 ) ) {
		return null;
	}
	return { id, parentId: loc.parent ? loc.parent.id : null, index: target };
}

/**
 * @param {Object} tree Tree.
 * @param {string} id   Node id.
 * @return {string|null} Parent id.
 */
export function parentId( tree, id ) {
	const loc = locate( tree, id );
	return loc && loc.parent ? loc.parent.id : null;
}

/**
 * @param {Object} tree Tree.
 * @param {string} id   Node id.
 * @return {string|null} First child id.
 */
export function firstChildId( tree, id ) {
	const node = locate( tree, id )?.node;
	return node && Array.isArray( node.children ) && node.children.length ? node.children[ 0 ].id : null;
}

/**
 * The chain from the root to a node: [{ id, type }].
 *
 * @param {Object} tree Tree.
 * @param {string} id   Node id.
 * @return {Object[]} Breadcrumb.
 */
export function breadcrumb( tree, id ) {
	const loc = locate( tree, id );
	return loc ? loc.path.map( ( n ) => ( { id: n.id, type: n.type } ) ) : [];
}
