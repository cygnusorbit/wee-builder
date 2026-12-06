/**
 * Drop target for drag and drop (canvas and Navigator share it).
 *
 * dropTarget( tree, rects, point, dragged, elementMap, options ) is pure: it
 * gets the node rectangles (from the canvas script, or from the Navigator's
 * rows, which contain their children), the pointer position in the same
 * coordinates, and what is dragged; it returns where a drop would insert:
 *
 *   { parentId, index, wrap, indicator } or null (not allowed here)
 *
 * - `index` is the position in the parent's list BEFORE the dragged nodes
 *   are taken out (the reducer's move() semantics);
 * - `wrap` (new elements only, nothing under the pointer) means: insert at
 *   the root inside a new container with a 1/1 column;
 * - `indicator` is { kind: 'line', orientation: 'horizontal'|'vertical',
 *   x, y, length } (a line between siblings) or { kind: 'inside', id, x, y,
 *   w, h } (an empty container or column is highlighted).
 *
 * The innermost node under the pointer is tried first, then its ancestors:
 * a node that may hold the dragged type takes it at the pointer position
 * among its children; otherwise the drop goes before/after that node in its
 * parent when the parent may hold it. Hierarchy comes from canContain();
 * depth and node limits are checked by the reducer when the drop happens.
 */
import { ROOT, canContain } from './hierarchy';

const kidsOf = ( node ) => ( node && Array.isArray( node.children ) ? node.children : [] );

const inside = ( r, p ) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/**
 * Whether child rects are laid out side by side ('x') or stacked ('y').
 *
 * @param {Object[]} rects  Child rects in list order.
 * @param {Object}   [box]  Parent rect (for a single child).
 * @param {string}   [type] Parent type.
 * @return {string} 'x' or 'y'.
 */
export function axisOf( rects, box, type ) {
	for ( let i = 1; i < rects.length; i++ ) {
		const a = rects[ i - 1 ];
		const b = rects[ i ];
		const overlap = Math.min( a.y + a.h, b.y + b.h ) - Math.max( a.y, b.y );
		if ( overlap > 0 && b.x >= a.x + a.w - 1 ) {
			return 'x';
		}
	}
	if ( rects.length === 1 && box && type === 'container' && rects[ 0 ].w < box.w * 0.95 ) {
		return 'x';
	}
	return 'y';
}

/** Whether the point comes before rect r (reading order on `axis`). */
function before( p, r, axis ) {
	if ( axis === 'x' ) {
		return p.y < r.y || ( p.y <= r.y + r.h && p.x < r.x + r.w / 2 );
	}
	return p.y < r.y + r.h / 2;
}

/**
 * Line indicator for position `index` in a list of child entries.
 *
 * @param {Object[]} entries [{ index, rect }] children that have a rect.
 * @param {number}   index   List position.
 * @param {string}   axis    'x' or 'y'.
 * @return {Object|null} Indicator.
 */
function lineAt( entries, index, axis ) {
	const next = entries.find( ( e ) => e.index >= index );
	const prev = [ ...entries ].reverse().find( ( e ) => e.index < index );
	if ( ! next && ! prev ) {
		return null;
	}
	if ( axis === 'x' ) {
		const r = ( next || prev ).rect;
		let x = next ? next.rect.x : prev.rect.x + prev.rect.w;
		if ( next && prev && Math.abs( prev.rect.y - next.rect.y ) < 1 ) {
			x = ( prev.rect.x + prev.rect.w + next.rect.x ) / 2;
		}
		return { kind: 'line', orientation: 'vertical', x, y: r.y, length: r.h };
	}
	const r = ( next || prev ).rect;
	let y = next ? next.rect.y : prev.rect.y + prev.rect.h;
	if ( next && prev ) {
		y = ( prev.rect.y + prev.rect.h + next.rect.y ) / 2;
	}
	return { kind: 'line', orientation: 'horizontal', x: r.x, y, length: r.w };
}

function insideTarget( node, list, parentId, rectMap, point, options, box, type ) {
	const entries = list
		.map( ( child, index ) => ( { index, rect: rectMap.get( child.id ) } ) )
		.filter( ( e ) => e.rect );
	if ( ! entries.length ) {
		const index = list.length;
		if ( ! box ) {
			return { parentId, index, indicator: null };
		}
		return list.length && options.axis === 'y'
			? { parentId, index, indicator: { kind: 'line', orientation: 'horizontal', x: box.x, y: box.y + box.h, length: box.w } }
			: { parentId, index, indicator: { kind: 'inside', id: node ? node.id : null, x: box.x, y: box.y, w: box.w, h: box.h } };
	}
	const axis = options.axis || axisOf( entries.map( ( e ) => e.rect ), box, type );
	const hit = entries.find( ( e ) => before( point, e.rect, axis ) );
	const index = hit ? hit.index : list.length;
	return { parentId, index, indicator: lineAt( entries, index, axis ) };
}

/**
 * @param {Object}   tree       Tree.
 * @param {Object[]} rects      [{ id, x, y, w, h }] node rectangles.
 * @param {Object}   point      { x, y } in the same coordinates.
 * @param {Object}   dragged    { types: string[], ids?: string[], isNew?: boolean,
 *                              rootOnly?: boolean (layout presets) }.
 * @param {Object}   elementMap type -> element.
 * @param {Object}   [options]  { axis: 'x'|'y' } force the layout axis (Navigator: 'y').
 * @return {Object|null} Target or null.
 */
export function dropTarget( tree, rects, point, dragged, elementMap, options = {} ) {
	const types = dragged && Array.isArray( dragged.types ) ? dragged.types : [];
	const ids = new Set( dragged && Array.isArray( dragged.ids ) ? dragged.ids : [] );
	if ( ! types.length || ! point ) {
		return null;
	}
	const rectMap = new Map();
	( rects || [] ).forEach( ( r ) => {
		if ( r && typeof r.id === 'string' ) {
			rectMap.set( r.id, r );
		}
	} );
	const allowed = ( parentType ) => ( ! dragged.rootOnly || parentType === ROOT ) && types.every( ( t ) => canContain( elementMap, parentType, t ) );

	// Innermost node under the pointer (path from the root).
	let path = [];
	const walk = ( list, trail ) =>
		list.forEach( ( node ) => {
			const r = rectMap.get( node.id );
			const next = [ ...trail, node ];
			if ( r && inside( r, point ) && next.length > path.length ) {
				path = next;
			}
			if ( ! ids.has( node.id ) ) {
				walk( kidsOf( node ), next );
			}
		} );
	walk( tree.root, [] );

	for ( let i = path.length - 1; i >= 0; i-- ) {
		const node = path[ i ];
		const parent = i > 0 ? path[ i - 1 ] : null;
		if ( ! ids.has( node.id ) && allowed( node.type ) ) {
			return insideTarget( node, kidsOf( node ), node.id, rectMap, point, options, rectMap.get( node.id ), node.type );
		}
		if ( allowed( parent ? parent.type : ROOT ) ) {
			const list = parent ? kidsOf( parent ) : tree.root;
			const entries = list.map( ( c, index ) => ( { index, rect: rectMap.get( c.id ) } ) ).filter( ( e ) => e.rect );
			const axis = options.axis || axisOf( entries.map( ( e ) => e.rect ), parent ? rectMap.get( parent.id ) : null, parent ? parent.type : ROOT );
			const own = list.indexOf( node );
			const index = before( point, rectMap.get( node.id ), axis ) ? own : own + 1;
			return { parentId: parent ? parent.id : null, index, indicator: lineAt( entries, index, axis ) };
		}
	}
	if ( path.length ) {
		return null;
	}
	// Nothing under the pointer: the page itself.
	if ( allowed( ROOT ) ) {
		return insideTarget( null, tree.root, null, rectMap, point, options, null, ROOT );
	}
	if ( dragged.isNew && types.length === 1 && elementMap.container && elementMap.column && canContain( elementMap, 'column', types[ 0 ] ) ) {
		const t = insideTarget( null, tree.root, null, rectMap, point, options, null, ROOT );
		return { ...t, wrap: true };
	}
	return null;
}
