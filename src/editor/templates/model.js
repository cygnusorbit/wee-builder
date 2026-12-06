/**
 * Pure helpers for the template library (no React, no network).
 *
 * - sectionFor( tree, id ): the container a "Save as template" saves: the
 *   node itself when it is a container, else its nearest container
 *   ancestor (a nested container counts), else null.
 * - templateTree( node ): the `{ version, root: [ node ] }` sent to
 *   POST /templates, without ids (the server assigns new ones).
 * - stripIds( nodes ): deep copies without `id`, so an insert always gets
 *   fresh ids from the reducer (inserting twice never duplicates ids).
 * - insertIndex( tree, selectedId ): same rule as layout presets: after the
 *   selected node's top-level container, else at the end of the page.
 */
import { locate } from '../model/tree';
import { presetIndex } from '../model/placement';

const isObj = ( v ) => v && typeof v === 'object' && ! Array.isArray( v );

/**
 * @param {Object}      tree Tree.
 * @param {string|null} id   Node id.
 * @return {Object|null} Container node.
 */
export function sectionFor( tree, id ) {
	const loc = locate( tree, id );
	if ( ! loc ) {
		return null;
	}
	for ( let i = loc.path.length - 1; i >= 0; i-- ) {
		if ( loc.path[ i ].type === 'container' ) {
			return loc.path[ i ];
		}
	}
	return null;
}

/**
 * @param {Array} nodes Nodes.
 * @return {Array} Copies without ids.
 */
export function stripIds( nodes ) {
	return ( Array.isArray( nodes ) ? nodes : [] ).filter( isObj ).map( ( node ) => {
		const { id, children, ...rest } = node; // eslint-disable-line no-unused-vars
		const copy = JSON.parse( JSON.stringify( rest ) );
		if ( Array.isArray( children ) ) {
			copy.children = stripIds( children );
		}
		return copy;
	} );
}

/**
 * @param {Object} node Container node.
 * @return {{version: number, root: Array}} Template tree.
 */
export function templateTree( node ) {
	return { version: 1, root: stripIds( [ node ] ) };
}

/**
 * Root nodes of a template's tree, ready for insertMany (no ids).
 *
 * @param {Object} template Template with `tree`.
 * @return {Array} Nodes.
 */
export function templateNodes( template ) {
	const tree = template && isObj( template.tree ) ? template.tree : null;
	return tree && Array.isArray( tree.root ) ? stripIds( tree.root ) : [];
}

/**
 * @param {Object}      tree       Tree.
 * @param {string|null} selectedId Selected id.
 * @return {number} Root index for the insert.
 */
export function insertIndex( tree, selectedId ) {
	return presetIndex( tree, selectedId );
}
