/**
 * Reducer cases for several nodes at once (P3): remove, duplicate, move
 * (same-parent siblings), insert (paste, drop), content patches (column
 * resize), advanced patches (multi-select Advanced tab) and the "+" insert
 * target. Every tree change is one undo step through `commit`. Refused
 * changes return the same state object, like the main reducer.
 *
 * syncSelection keeps `selectedIds` (all selected ids) in step with
 * `selectedId` (the primary one) after every action.
 */
import { T } from './actions';
import {
	DEVICES, locate, collectIds, removeNode, insertNode, updateNode,
	cloneWithNewIds, subtreeDepth, countNodes,
} from '../model/tree';
import { ROOT, MAX_DEPTH, MAX_NODES, canContain } from '../model/hierarchy';
import { topLevelIds, sameParent } from '../model/selection';
import { MOTION_FX_KEYS } from '../model/interactions';

const isObj = ( v ) => v && typeof v === 'object' && ! Array.isArray( v );
const list = ( v ) => ( Array.isArray( v ) ? v : [] );

/**
 * @param {Object} prev State before the action.
 * @param {Object} next State after it (not prev).
 * @return {Object} next, with selectedIds/insertTarget consistent.
 */
export function syncSelection( prev, next ) {
	let ids = list( next.selectedIds );
	if ( next.selectedIds === prev.selectedIds && next.selectedId !== prev.selectedId ) {
		// A new primary replaces the selection; a primary that was removed
		// from the tree only drops out of it (filtered below); any other
		// deselection (Escape, loading a tree) clears it.
		const removed = next.selectedId === null && prev.selectedId && next.tree !== prev.tree && ! collectIds( next.tree ).has( prev.selectedId );
		if ( ! removed ) {
			ids = next.selectedId ? [ next.selectedId ] : [];
		}
	}
	let target = next.insertTarget || null;
	if ( next.tree !== prev.tree ) {
		const all = collectIds( next.tree );
		ids = ids.filter( ( id ) => all.has( id ) );
		if ( target && target.parentId !== null && ! all.has( target.parentId ) ) {
			target = null;
		}
	}
	let primary = next.selectedId;
	if ( primary && ! ids.includes( primary ) ) {
		ids = [ ...ids, primary ];
	}
	if ( ! primary && ids.length ) {
		primary = ids[ ids.length - 1 ];
	}
	const same = ids.length === list( next.selectedIds ).length && ids.every( ( id, i ) => id === next.selectedIds[ i ] );
	if ( same && primary === next.selectedId && target === ( next.insertTarget || null ) ) {
		return next;
	}
	return { ...next, selectedIds: ids, selectedId: primary, insertTarget: target };
}

/**
 * @param {Object} ctx Helpers from createReducer: elementMap, factoryFor,
 *                     fits, commit, nodeFrom, keepSelection.
 * @return {Function} ( state, action ) => state.
 */
export function createBulkReducer( { elementMap, factoryFor, fits, commit, nodeFrom, keepSelection } ) {
	const parentType = ( loc ) => ( loc ? loc.node.type : ROOT );

	const removeMany = ( state, action ) => {
		const ids = topLevelIds( state.tree, action.ids );
		if ( ! ids.length ) {
			return state;
		}
		const tree = ids.reduce( ( t, id ) => removeNode( t, id ), state.tree );
		return commit( state, tree, null, action.at, keepSelection( state, tree ) );
	};

	const duplicateMany = ( state, action ) => {
		const ids = topLevelIds( state.tree, action.ids );
		if ( ! ids.length ) {
			return state;
		}
		const newId = factoryFor( state.tree );
		let tree = state.tree;
		const copies = [];
		for ( const id of ids ) {
			const loc = locate( tree, id );
			const copy = cloneWithNewIds( loc.node, newId );
			if ( countNodes( tree.root ) + countNodes( [ copy ] ) > MAX_NODES ) {
				return state;
			}
			tree = insertNode( tree, loc.parent ? loc.parent.id : null, loc.index + 1, copy );
			copies.push( copy.id );
		}
		return commit( state, tree, null, action.at, { selectedId: copies[ copies.length - 1 ], selectedIds: copies } );
	};

	const moveMany = ( state, action ) => {
		const ids = topLevelIds( state.tree, action.ids );
		if ( ! ids.length || ! sameParent( state.tree, ids ) ) {
			return state;
		}
		const target = action.parentId === null ? null : locate( state.tree, action.parentId );
		if ( action.parentId !== null && ( ! target || target.path.some( ( n ) => ids.includes( n.id ) ) ) ) {
			return state;
		}
		const locs = ids.map( ( id ) => locate( state.tree, id ) );
		const depth = target ? target.depth : 0;
		if ( locs.some( ( l ) => ! canContain( elementMap, parentType( target ), l.node.type ) || depth + subtreeDepth( l.node ) > MAX_DEPTH ) ) {
			return state;
		}
		const fromParent = locs[ 0 ].parent ? locs[ 0 ].parent.id : null;
		const targetList = target ? list( target.node.children ) : state.tree.root;
		let index = Number.isInteger( action.index ) ? Math.max( 0, Math.min( action.index, targetList.length ) ) : targetList.length;
		if ( fromParent === action.parentId ) {
			index -= locs.filter( ( l ) => l.index < index ).length;
		}
		let tree = ids.reduce( ( t, id ) => removeNode( t, id ), state.tree );
		locs.forEach( ( l, i ) => {
			tree = insertNode( tree, action.parentId, index + i, l.node );
		} );
		if ( JSON.stringify( tree ) === JSON.stringify( state.tree ) ) {
			return state;
		}
		return commit( state, tree, null, action.at );
	};

	const insertMany = ( state, action ) => {
		const nodes = list( action.nodes );
		if ( ! nodes.length ) {
			return state;
		}
		const parentList = action.parentId === null ? state.tree.root : list( locate( state.tree, action.parentId )?.node.children );
		let index = Number.isInteger( action.index ) ? Math.max( 0, Math.min( action.index, parentList.length ) ) : parentList.length;
		let tree = state.tree;
		const added = [];
		for ( const raw of nodes ) {
			const node = nodeFrom( raw, tree );
			if ( ! node || ! fits( tree, action.parentId, node, countNodes( [ node ] ) ) ) {
				return state;
			}
			tree = insertNode( tree, action.parentId, index++, node );
			added.push( node.id );
		}
		return commit( state, tree, null, action.at, {
			selectedId: added[ added.length - 1 ],
			selectedIds: added,
			panelTab: 'settings',
			insertTarget: null,
		} );
	};

	const updateContentMany = ( state, action ) => {
		let tree = state.tree;
		for ( const u of list( action.updates ) ) {
			if ( ! u || ! isObj( u.patch ) || ! locate( tree, u.id ) ) {
				return state;
			}
			tree = updateNode( tree, u.id, ( n ) => ( { ...n, content: { ...n.content, ...u.patch } } ) );
		}
		if ( JSON.stringify( tree ) === JSON.stringify( state.tree ) ) {
			return state;
		}
		return commit( state, tree, null, action.at );
	};

	const updateAdvancedMany = ( state, action ) => {
		const p = isObj( action.patch ) ? action.patch : {};
		const hide = isObj( p.hide ) && DEVICES.includes( p.hide.device ) ? p.hide : null;
		const ids = list( action.ids ).filter( ( id ) => locate( state.tree, id ) );
		if ( ! ids.length || ( ! hide && typeof p.cssClass !== 'string' && p.clearMotion !== true ) ) {
			return state;
		}
		let tree = state.tree;
		ids.forEach( ( id ) => {
			tree = updateNode( tree, id, ( n ) => {
				const adv = { hideOn: [], cssId: '', cssClass: '', ...n.advanced };
				let hideOn = list( adv.hideOn );
				if ( hide ) {
					hideOn = hide.on ? [ ...hideOn, hide.device ] : hideOn.filter( ( d ) => d !== hide.device );
				}
				const next = {
					...adv,
					hideOn: DEVICES.filter( ( d ) => hideOn.includes( d ) ),
					cssClass: typeof p.cssClass === 'string' ? p.cssClass : adv.cssClass,
				};
				if ( p.clearMotion === true ) {
					// wee-patch-314: every interaction and motion effect of the node.
					delete next.interactions;
					delete next.fxOff;
					if ( isObj( next.fx ) ) {
						const fx = { ...next.fx };
						MOTION_FX_KEYS.forEach( ( k ) => delete fx[ k ] );
						if ( Object.keys( fx ).length ) {
							next.fx = fx;
						} else {
							delete next.fx;
						}
					}
				}
				return { ...n, advanced: next };
			} );
		} );
		if ( JSON.stringify( tree ) === JSON.stringify( state.tree ) ) {
			return state;
		}
		return commit( state, tree, null, action.at );
	};

	const setInsertTarget = ( state, action ) => {
		const t = action.target;
		if ( t === null ) {
			return state.insertTarget ? { ...state, insertTarget: null } : state;
		}
		if ( ! isObj( t ) || ( t.parentId !== null && ! locate( state.tree, t.parentId ) ) ) {
			return state;
		}
		return { ...state, insertTarget: { parentId: t.parentId, index: Number.isInteger( t.index ) ? t.index : null }, panelTab: 'elements' };
	};

	const handlers = {
		[ T.REMOVE_MANY ]: removeMany,
		[ T.DUPLICATE_MANY ]: duplicateMany,
		[ T.MOVE_MANY ]: moveMany,
		[ T.INSERT_MANY ]: insertMany,
		[ T.UPDATE_CONTENT_MANY ]: updateContentMany,
		[ T.UPDATE_ADVANCED_MANY ]: updateAdvancedMany,
		[ T.SET_INSERT_TARGET ]: setInsertTarget,
	};

	return ( state, action ) => ( Object.prototype.hasOwnProperty.call( handlers, action.type ) ? handlers[ action.type ]( state, action ) : state );
}
