/**
 * The editor reducer: one pure function (state, action) => state. Every tree
 * change goes through `commit`, which records undo history, marks the
 * document dirty and bumps `revision`. Refused changes (hierarchy, limits,
 * unknown ids) return the same state object.
 */
import { T } from './actions';
import { record, undo as undoStep, redo as redoStep, emptyHistory } from './history';
import {
	DEVICES, STATES, coerceTree, locate, collectIds, removeNode, insertNode, updateNode,
	cloneWithNewIds, makeNode, subtreeDepth, countNodes,
} from '../model/tree';
import { ROOT, MAX_DEPTH, MAX_NODES, canContain, subtreeAllowed } from '../model/hierarchy';
import { createIdFactory, ID_PATTERN } from '../support/ids';
import { buildPreset, randomId } from '../model/layoutPresets';
import { createBulkReducer, syncSelection } from './bulk';
import { renameClassInTree, deleteClassInTree } from '../style/classes';
import { cleanInteractions, cleanFxOff } from '../model/interactions';

/**
 * Dynamic bindings `{ fieldKey: { tag, args } }` (same rules as
 * Model\\Sanitizer::dynamic in PHP): bad keys, tags and args are dropped.
 */
export function cleanDynamic( raw ) {
	const out = {};
	if ( ! isObj( raw ) ) {
		return out;
	}
	for ( const key of Object.keys( raw ) ) {
		const b = raw[ key ];
		if ( Object.keys( out ).length >= 12 ) {
			break;
		}
		if ( ! /^[A-Za-z][A-Za-z0-9_]{0,40}$/.test( key ) || ! isObj( b ) || typeof b.tag !== 'string' || ! /^[a-z0-9_-]{1,40}$/.test( b.tag ) ) {
			continue;
		}
		const args = {};
		if ( isObj( b.args ) ) {
			for ( const name of Object.keys( b.args ) ) {
				const v = b.args[ name ];
				if ( Object.keys( args ).length < 6 && /^[a-z][a-z0-9_]{0,30}$/.test( name ) && ( typeof v === 'string' || Number.isInteger( v ) ) ) {
					args[ name ] = String( v ).slice( 0, 200 );
				}
			}
		}
		out[ key ] = { tag: b.tag, args };
	}
	return out;
}

const PANEL_TABS = [ 'elements', 'settings', 'interactions' ];
const SETTINGS_TABS = [ 'content', 'style', 'advanced' ];
const TOAST_LIMIT = 5;

const isObj = ( v ) => v && typeof v === 'object' && ! Array.isArray( v );
const same = ( a, b ) => JSON.stringify( a ) === JSON.stringify( b );

function commit( state, tree, key, at, extra ) {
	if ( tree === state.tree ) {
		return state;
	}
	return {
		...state,
		...extra,
		tree,
		history: record( state.history, state.tree, key, at ),
		dirty: true,
		revision: state.revision + 1,
	};
}

/**
 * @param {Object}   options
 * @param {Object}   options.elementMap type -> element config.
 * @param {Function} [options.rng]      Id candidates (default random).
 * @return {Function} Reducer.
 */
export function createReducer( { elementMap = {}, rng = randomId } = {} ) {
	const factoryFor = ( tree, taken = collectIds( tree ) ) => {
		const make = createIdFactory( rng, ( id ) => taken.has( id ) );
		return () => {
			const id = make();
			taken.add( id );
			return id;
		};
	};

	const parentType = ( loc ) => ( loc ? loc.node.type : ROOT );

	/** Fits under parent (null = root): hierarchy, depth and node limits. */
	const fits = ( tree, parentId, node, extraNodes ) => {
		const loc = parentId === null ? null : locate( tree, parentId );
		if ( parentId !== null && ! loc ) {
			return false;
		}
		const depth = loc ? loc.depth : 0;
		return (
			subtreeAllowed( elementMap, parentType( loc ), node ) &&
			depth + subtreeDepth( node ) <= MAX_DEPTH &&
			countNodes( tree.root ) + extraNodes <= MAX_NODES
		);
	};

	const withWrapper = ( node, element, newId ) => {
		const wrapper = element.childWrapper && elementMap[ element.childWrapper ];
		if ( wrapper && canContain( elementMap, element.type, wrapper.type ) ) {
			node.children = [ makeNode( wrapper, newId ) ];
		}
		return node;
	};

	const nodeFrom = ( raw, tree ) => {
		const taken = collectIds( tree );
		const newId = factoryFor( tree, taken );
		if ( typeof raw === 'string' ) {
			const element = Object.prototype.hasOwnProperty.call( elementMap, raw ) ? elementMap[ raw ] : null;
			return element ? withWrapper( makeNode( element, newId ), element, newId ) : null;
		}
		// A node object: deep copy; keep valid unused ids, replace the others.
		const prep = ( n ) => {
			if ( ! isObj( n ) || typeof n.type !== 'string' ) {
				return null;
			}
			const keep = typeof n.id === 'string' && ID_PATTERN.test( n.id ) && ! taken.has( n.id );
			const out = {
				id: keep ? n.id : newId(),
				type: n.type,
				content: isObj( n.content ) ? JSON.parse( JSON.stringify( n.content ) ) : {},
				style: isObj( n.style ) ? JSON.parse( JSON.stringify( n.style ) ) : {},
				advanced: isObj( n.advanced )
					? JSON.parse( JSON.stringify( n.advanced ) )
					: { hideOn: [], cssId: '', cssClass: '' },
			};
			taken.add( out.id );
			if ( Array.isArray( n.children ) ) {
				out.children = n.children.map( prep ).filter( Boolean );
			}
			return out;
		};
		return prep( raw );
	};

	const doInsert = ( state, parentId, index, node, at ) => {
		if ( ! node || ! fits( state.tree, parentId, node, countNodes( [ node ] ) ) ) {
			return state;
		}
		const tree = insertNode( state.tree, parentId, index, node );
		return commit( state, tree, null, at, { selectedId: node.id, panelTab: 'settings', insertTarget: null } );
	};

	const patchNode = ( state, id, key, at, fn ) => {
		const node = locate( state.tree, id )?.node;
		if ( ! node ) {
			return state;
		}
		const next = fn( node );
		if ( ! next || same( next, node ) ) {
			return state;
		}
		return commit( state, updateNode( state.tree, id, () => next ), key, at );
	};

	const patchKeys = ( patch ) => Object.keys( patch ).sort().join( ',' );

	const keepSelection = ( state, tree ) => {
		const ids = collectIds( tree );
		return {
			selectedId: ids.has( state.selectedId ) ? state.selectedId : null,
			hoverId: ids.has( state.hoverId ) ? state.hoverId : null,
		};
	};

	const bulk = createBulkReducer( { elementMap, factoryFor, fits, commit, nodeFrom, keepSelection } );

	return function reducer( state, action ) {
		const next = baseReducer( state, action );
		return next === state ? state : syncSelection( state, next );
	};

	function baseReducer( state, action ) {
		const at = action.at;
		switch ( action.type ) {
			case T.LOAD_TREE:
				return {
					...state,
					tree: coerceTree( action.tree ),
					history: emptyHistory(),
					selectedId: null,
					hoverId: null,
					dirty: action.dirty === true,
					saveError: null,
					revision: state.revision + 1,
				};

			case T.SELECT: {
				if ( action.id !== null && ! locate( state.tree, action.id ) ) {
					return state;
				}
				const ids = Array.isArray( state.selectedIds ) ? state.selectedIds : [];
				if ( action.mode === 'toggle' && action.id !== null ) {
					const nextIds = ids.includes( action.id ) ? ids.filter( ( x ) => x !== action.id ) : [ ...ids, action.id ];
					const primary = nextIds.includes( action.id ) ? action.id : nextIds[ nextIds.length - 1 ] || null;
					return {
						...state,
						selectedId: primary,
						selectedIds: nextIds,
						insertTarget: null,
						panelTab: primary ? 'settings' : 'elements',
					};
				}
				if ( action.id === state.selectedId && ids.length <= 1 ) {
					return state;
				}
				return {
					...state,
					selectedId: action.id,
					selectedIds: action.id ? [ action.id ] : [],
					insertTarget: null,
					panelTab: action.id ? 'settings' : 'elements',
				};
			}

			case T.HOVER:
				if ( action.id === state.hoverId || ( action.id !== null && ! locate( state.tree, action.id ) ) ) {
					return state;
				}
				return { ...state, hoverId: action.id };

			case T.SET_DEVICE:
				return DEVICES.includes( action.device ) && action.device !== state.device
					? { ...state, device: action.device }
					: state;

			case T.SET_PANEL_TAB:
				return PANEL_TABS.includes( action.tab ) ? { ...state, panelTab: action.tab } : state;

			case T.SET_SETTINGS_TAB:
				return SETTINGS_TABS.includes( action.tab ) ? { ...state, settingsTab: action.tab } : state;

			case T.TOGGLE_NAVIGATOR:
				return {
					...state,
					navigatorOpen: typeof action.open === 'boolean' ? action.open : ! state.navigatorOpen,
				};

			case T.INSERT:
				return doInsert( state, action.parentId, action.index, nodeFrom( action.node, state.tree ), at );

			case T.INSERT_PRESET:
				return doInsert( state, null, action.index, buildPreset( action.key, factoryFor( state.tree ) ), at );

			case T.REMOVE: {
				const loc = locate( state.tree, action.id );
				if ( ! loc ) {
					return state;
				}
				const tree = removeNode( state.tree, action.id );
				return commit( state, tree, null, at, keepSelection( state, tree ) );
			}

			case T.DUPLICATE: {
				const loc = locate( state.tree, action.id );
				if ( ! loc ) {
					return state;
				}
				const copy = cloneWithNewIds( loc.node, factoryFor( state.tree ) );
				if ( countNodes( state.tree.root ) + countNodes( [ copy ] ) > MAX_NODES ) {
					return state;
				}
				const tree = insertNode( state.tree, loc.parent ? loc.parent.id : null, loc.index + 1, copy );
				return commit( state, tree, null, at, { selectedId: copy.id } );
			}

			case T.MOVE: {
				const loc = locate( state.tree, action.id );
				if ( ! loc ) {
					return state;
				}
				const target = action.parentId === null ? null : locate( state.tree, action.parentId );
				if ( action.parentId !== null && ( ! target || target.path.some( ( n ) => n.id === action.id ) ) ) {
					return state;
				}
				if (
					! canContain( elementMap, parentType( target ), loc.node.type ) ||
					( target ? target.depth : 0 ) + subtreeDepth( loc.node ) > MAX_DEPTH
				) {
					return state;
				}
				const fromParent = loc.parent ? loc.parent.id : null;
				let index = Number.isInteger( action.index ) ? action.index : Infinity;
				if ( fromParent === action.parentId && loc.index < index ) {
					index -= 1;
				}
				if ( fromParent === action.parentId && Math.min( index, loc.list.length - 1 ) === loc.index ) {
					return state;
				}
				const removed = removeNode( state.tree, action.id );
				const tree = insertNode( removed, action.parentId, index === Infinity ? undefined : index, loc.node );
				return commit( state, tree, null, at );
			}

			case T.UPDATE_CONTENT:
				if ( ! isObj( action.patch ) ) {
					return state;
				}
				return patchNode( state, action.id, 'c:' + action.id + ':' + patchKeys( action.patch ), at, ( node ) => ( {
					...node,
					content: { ...node.content, ...action.patch },
				} ) );

			case T.UPDATE_STYLE:
				if ( ! isObj( action.patch ) || ! ( DEVICES.includes( action.device ) || STATES.includes( action.device ) ) ) {
					return state;
				}
				return patchNode(
					state,
					action.id,
					's:' + action.id + ':' + action.device + ':' + patchKeys( action.patch ),
					at,
					( node ) => {
						const props = { ...( isObj( node.style[ action.device ] ) ? node.style[ action.device ] : {} ) };
						for ( const [ k, v ] of Object.entries( action.patch ) ) {
							if ( v === null || v === undefined || v === '' ) {
								delete props[ k ];
							} else {
								props[ k ] = v;
							}
						}
						const style = { ...node.style };
						if ( Object.keys( props ).length ) {
							style[ action.device ] = props;
						} else {
							delete style[ action.device ];
						}
						if ( ! isObj( action.off ) ) {
							return { ...node, style };
						}
						// wee-patch-155: hidden layers, kept per "<device>:<prop>".
						const layersOff = { ...( isObj( node.advanced && node.advanced.layersOff ) ? node.advanced.layersOff : {} ) };
						for ( const [ k, list ] of Object.entries( action.off ) ) {
							const items = Array.isArray( list )
								? list.filter( ( h ) => isObj( h ) && Number.isInteger( h.i ) && h.i >= 0 && typeof h.v === 'string' && h.v !== '' ).slice( 0, 12 )
								: [];
							if ( items.length ) {
								layersOff[ action.device + ':' + k ] = items;
							} else {
								delete layersOff[ action.device + ':' + k ];
							}
						}
						const advanced = { hideOn: [], cssId: '', cssClass: '', ...node.advanced };
						if ( Object.keys( layersOff ).length ) {
							advanced.layersOff = layersOff;
						} else {
							delete advanced.layersOff;
						}
						return { ...node, style, advanced };
					}
				);

			case T.RENAME_CLASS:
				if ( typeof action.from !== 'string' || typeof action.to !== 'string' ) {
					return state;
				}
				return commit( state, renameClassInTree( state.tree, action.from, action.to ), null, at );

			case T.DELETE_CLASS:
				if ( typeof action.name !== 'string' || ! action.name ) {
					return state;
				}
				return commit( state, deleteClassInTree( state.tree, action.name ), null, at );

			case T.UPDATE_ADVANCED:
				if ( ! isObj( action.patch ) ) {
					return state;
				}
				return patchNode( state, action.id, 'a:' + action.id + ':' + patchKeys( action.patch ), at, ( node ) => {
					const next = { hideOn: [], cssId: '', cssClass: '', ...node.advanced };
					const p = action.patch;
					if ( Array.isArray( p.hideOn ) ) {
						next.hideOn = DEVICES.filter( ( d ) => p.hideOn.includes( d ) );
					}
					if ( typeof p.cssId === 'string' ) {
						next.cssId = p.cssId;
					}
					if ( typeof p.cssClass === 'string' ) {
						next.cssClass = p.cssClass;
					}
					if ( Object.prototype.hasOwnProperty.call( p, 'dynamic' ) ) {
						const dyn = cleanDynamic( p.dynamic );
						if ( Object.keys( dyn ).length ) {
							next.dynamic = dyn;
						} else {
							delete next.dynamic;
						}
					}
					if ( Object.prototype.hasOwnProperty.call( p, 'interactions' ) ) {
						const list = cleanInteractions( p.interactions );
						if ( list.length ) {
							next.interactions = list;
						} else {
							delete next.interactions;
						}
					}
					if ( Array.isArray( p.fxOff ) ) {
						const off = cleanFxOff( p.fxOff );
						if ( off.length ) {
							next.fxOff = off;
						} else {
							delete next.fxOff;
						}
					}
					if ( isObj( p.fx ) ) {
						const fx = { ...( isObj( next.fx ) ? next.fx : {} ) };
						for ( const [ k, v ] of Object.entries( p.fx ) ) {
							if ( v === null || v === undefined || v === '' || v === false || ( isObj( v ) && ! v.url ) ) {
								delete fx[ k ];
							} else {
								fx[ k ] = v;
							}
						}
						if ( Object.keys( fx ).length ) {
							next.fx = fx;
						} else {
							delete next.fx;
						}
					}
					return { ...node, advanced: next };
				} );

			case T.UNDO:
			case T.REDO: {
				const step = ( action.type === T.UNDO ? undoStep : redoStep )( state.history, state.tree );
				if ( ! step ) {
					return state;
				}
				return {
					...state,
					...keepSelection( state, step.tree ),
					tree: step.tree,
					history: step.history,
					dirty: true,
					revision: state.revision + 1,
				};
			}

			case T.MARK_SAVED: {
				if ( action.revision !== state.revision ) {
					return { ...state, saving: false, saveError: null };
				}
				const server = isObj( action.tree ) ? coerceTree( action.tree ) : null;
				const tree = server && ! same( server, state.tree ) ? server : state.tree;
				return {
					...state,
					...keepSelection( state, tree ),
					tree,
					saving: false,
					saveError: null,
					dirty: false,
				};
			}

			case T.SET_POST_STATUS:
				return { ...state, postStatus: action.status, viewUrl: action.viewUrl || state.viewUrl };

			case T.SET_SAVING:
				return { ...state, saving: action.saving, saveError: action.saving ? null : action.error };

			case T.TOAST: {
				const id = state.toastSeq + 1;
				const toasts = [ ...state.toasts, { id, message: action.message, kind: action.kind } ];
				return { ...state, toastSeq: id, toasts: toasts.slice( -TOAST_LIMIT ) };
			}

			case T.DISMISS_TOAST:
				return { ...state, toasts: state.toasts.filter( ( t ) => t.id !== action.id ) };
		}
		return bulk( state, action );
	}
}
