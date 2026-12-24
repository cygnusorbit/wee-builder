/**
 * Pure, immutable helpers on the document tree
 * `{ version: 1, root: [ node ] }`. Nothing here mutates its input.
 */

export const DEVICES = Object.freeze( [ 'desktop', 'tablet', 'mobile' ] );

/** Interaction states stored in node.style next to the devices. */
export const STATES = Object.freeze( [ 'hover', 'focus', 'active', 'slide' ] );

export const emptyTree = () => ( { version: 1, root: [] } );

const isObj = ( v ) => v && typeof v === 'object' && ! Array.isArray( v );

/**
 * A tree with the expected outer shape (content is not validated: the
 * server's Model\Tree does that on save and render).
 *
 * @param {*} raw Raw tree.
 * @return {{version: number, root: Object[]}} Tree.
 */
export function coerceTree( raw ) {
	if ( ! isObj( raw ) || ! Array.isArray( raw.root ) ) {
		return emptyTree();
	}
	const fix = ( node ) => {
		if ( ! isObj( node ) || typeof node.type !== 'string' || typeof node.id !== 'string' ) {
			return null;
		}
		const out = {
			id: node.id,
			type: node.type,
			content: isObj( node.content ) ? node.content : {},
			style: isObj( node.style ) ? node.style : {},
			advanced: isObj( node.advanced ) ? node.advanced : { hideOn: [], cssId: '', cssClass: '' },
		};
		if ( Array.isArray( node.children ) ) {
			out.children = node.children.map( fix ).filter( Boolean );
		}
		return out;
	};
	return { version: 1, root: raw.root.map( fix ).filter( Boolean ) };
}

/**
 * Location of a node: { node, parent (node|null), list, index, depth, path }.
 *
 * @param {Object} tree Tree.
 * @param {string} id   Node id.
 * @return {Object|null} Location or null.
 */
export function locate( tree, id ) {
	const walk = ( list, parent, depth, path ) => {
		for ( let i = 0; i < list.length; i++ ) {
			const node = list[ i ];
			if ( node.id === id ) {
				return { node, parent, list, index: i, depth, path: [ ...path, node ] };
			}
			if ( Array.isArray( node.children ) ) {
				const found = walk( node.children, node, depth + 1, [ ...path, node ] );
				if ( found ) {
					return found;
				}
			}
		}
		return null;
	};
	return id ? walk( tree.root, null, 1, [] ) : null;
}

export const findNode = ( tree, id ) => locate( tree, id )?.node || null;

/**
 * Depth of a subtree (a leaf is 1).
 *
 * @param {Object} node Node.
 * @return {number} Depth.
 */
export function subtreeDepth( node ) {
	const kids = Array.isArray( node.children ) ? node.children : [];
	return 1 + kids.reduce( ( m, c ) => Math.max( m, subtreeDepth( c ) ), 0 );
}

/**
 * Number of nodes in a list of nodes (recursive).
 *
 * @param {Object[]} list Nodes.
 * @return {number} Count.
 */
export function countNodes( list ) {
	return list.reduce(
		( n, node ) => n + 1 + ( Array.isArray( node.children ) ? countNodes( node.children ) : 0 ),
		0
	);
}

/**
 * Every id in the tree.
 *
 * @param {Object} tree Tree.
 * @return {Set<string>} Ids.
 */
export function collectIds( tree ) {
	const ids = new Set();
	const walk = ( list ) =>
		list.forEach( ( n ) => {
			ids.add( n.id );
			if ( Array.isArray( n.children ) ) {
				walk( n.children );
			}
		} );
	walk( tree.root );
	return ids;
}

/**
 * Replace the children list of `parentId` (null = root) via `fn( list )`.
 *
 * @param {Object}      tree     Tree.
 * @param {string|null} parentId Parent id or null for the root.
 * @param {Function}    fn       ( list ) => new list.
 * @return {Object} New tree (the same tree when the parent is missing).
 */
export function updateChildren( tree, parentId, fn ) {
	if ( parentId === null ) {
		return { ...tree, root: fn( tree.root ) };
	}
	let hit = false;
	const walk = ( list ) =>
		list.map( ( node ) => {
			if ( hit || ! Array.isArray( node.children ) ) {
				return node;
			}
			if ( node.id === parentId ) {
				hit = true;
				return { ...node, children: fn( node.children ) };
			}
			const children = walk( node.children );
			return children === node.children || ! hit ? node : { ...node, children };
		} );
	const root = walk( tree.root );
	return hit ? { ...tree, root } : tree;
}

/**
 * Replace one node via `fn( node )`.
 *
 * @param {Object}   tree Tree.
 * @param {string}   id   Node id.
 * @param {Function} fn   ( node ) => new node.
 * @return {Object} New tree (the same tree when the id is missing).
 */
export function updateNode( tree, id, fn ) {
	const loc = locate( tree, id );
	if ( ! loc ) {
		return tree;
	}
	return updateChildren( tree, loc.parent ? loc.parent.id : null, ( list ) =>
		list.map( ( n ) => ( n.id === id ? fn( n ) : n ) )
	);
}

/**
 * Remove a node (with its subtree).
 *
 * @param {Object} tree Tree.
 * @param {string} id   Node id.
 * @return {Object} New tree.
 */
export function removeNode( tree, id ) {
	const loc = locate( tree, id );
	if ( ! loc ) {
		return tree;
	}
	return updateChildren( tree, loc.parent ? loc.parent.id : null, ( list ) =>
		list.filter( ( n ) => n.id !== id )
	);
}

/**
 * Insert a node into a parent's list at index (clamped).
 *
 * @param {Object}      tree     Tree.
 * @param {string|null} parentId Parent id or null.
 * @param {number}      index    Position.
 * @param {Object}      node     Node.
 * @return {Object} New tree.
 */
export function insertNode( tree, parentId, index, node ) {
	return updateChildren( tree, parentId, ( list ) => {
		const i = Number.isInteger( index ) ? Math.max( 0, Math.min( index, list.length ) ) : list.length;
		return [ ...list.slice( 0, i ), node, ...list.slice( i ) ];
	} );
}

/**
 * Deep copy of a subtree with fresh ids.
 *
 * @param {Object}   node  Node.
 * @param {Function} newId () => id.
 * @return {Object} Copy.
 */
export function cloneWithNewIds( node, newId ) {
	const copy = JSON.parse( JSON.stringify( node ) );
	const walk = ( n ) => {
		n.id = newId();
		if ( Array.isArray( n.children ) ) {
			n.children.forEach( walk );
		}
	};
	walk( copy );
	return copy;
}

/**
 * A new node of `type` from the element's defaults.
 *
 * @param {Object}   element Element config.
 * @param {Function} newId   () => id.
 * @return {Object} Node.
 */
export function makeNode( element, newId ) {
	const saved = element.savedDefault && typeof element.savedDefault === 'object' ? JSON.parse( JSON.stringify( element.savedDefault ) ) : {}; // wee-patch-1180
	const plain = ( v ) => ( v && typeof v === 'object' && ! Array.isArray( v ) ? v : {} );
	const node = {
		id: newId(),
		type: element.type,
		content: { ...JSON.parse( JSON.stringify( element.defaults || {} ) ), ...plain( saved.content ) },
		style: plain( saved.style ),
		advanced: { hideOn: [], cssId: '', cssClass: '', ...plain( saved.advanced ) },
	};
	if ( Array.isArray( element.allowedChildren ) ) {
		node.children = [];
	}
	return node;
}

/**
 * Depth-first list of { node, depth, parentId }.
 *
 * @param {Object} tree Tree.
 * @return {Object[]} Flat list.
 */
export function flatten( tree ) {
	const out = [];
	const walk = ( list, depth, parentId ) =>
		list.forEach( ( node ) => {
			out.push( { node, depth, parentId } );
			if ( Array.isArray( node.children ) ) {
				walk( node.children, depth + 1, node.id );
			}
		} );
	walk( tree.root, 1, null );
	return out;
}
