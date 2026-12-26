/**
 * What the editor does with canvas events (P3), without React, so it can be
 * tested with a fake bridge: selection (Shift/Ctrl/Cmd toggles), toolbar
 * actions, inline text commits, drag and drop from the canvas handle or the
 * Elements panel (through the drag hub "zone"), and column resize.
 */
import { __ } from '@wordpress/i18n';
import {
	select, hover, duplicate, duplicateMany, remove, removeMany, insert,
	setInsertTarget, updateStyle, updateContent, updateContentMany, toast, T,
} from '../store/actions';
import { locate } from '../model/tree';
import { sameParent, topLevelIds } from '../model/selection';
import { columnResize } from '../model/resizeColumns';
import { createDragSession } from '../dnd/dragSession';
import { sanitizeRichText, plainText } from '../support/richtext';
import { frameToHost, hostToFrame } from './frameScale';

const AUTOSCROLL_EDGE = 40;
const AUTOSCROLL_STEP = 24;

/**
 * Which element types are edited inline, and how: the first richtext field
 * (rich) or the `text` field of type text (plain).
 *
 * @param {Object[]} elements Config elements.
 * @return {Object} type -> { field, mode }.
 */
export function editableMap( elements ) {
	const out = {};
	( elements || [] ).forEach( ( el ) => {
		const fields = Array.isArray( el.schema ) ? el.schema : [];
		const rich = fields.find( ( f ) => f.type === 'richtext' && ( f.tab || 'content' ) === 'content' );
		const plain = fields.find( ( f ) => f.key === 'text' && f.type === 'text' );
		if ( rich ) {
			out[ el.type ] = { field: rich.key, mode: 'rich' };
		} else if ( plain ) {
			out[ el.type ] = { field: plain.key, mode: 'plain' };
		}
	} );
	return out;
}

/** Strings the canvas extensions show (toolbar, inline toolbar, resize). */
export function canvasStrings() {
	return {
		drag: __( 'Drag to move', 'wee-builder' ),
		duplicate: __( 'Duplicate', 'wee-builder' ),
		remove: __( 'Delete', 'wee-builder' ),
		addAfter: __( 'Add an element after this one', 'wee-builder' ),
		addColumn: __( 'Add a column after this one', 'wee-builder' ),
		addElement: __( 'Add element', 'wee-builder' ),
		addColumnInto: __( 'Add column', 'wee-builder' ),
		selectParent: __( 'Select', 'wee-builder' ),
		resize: __( 'Drag to resize the column', 'wee-builder' ),
		textToolbar: __( 'Text formatting', 'wee-builder' ),
		bold: __( 'Bold', 'wee-builder' ),
		italic: __( 'Italic', 'wee-builder' ),
		underline: __( 'Underline', 'wee-builder' ),
		link: __( 'Link', 'wee-builder' ),
		linkShort: __( 'Link', 'wee-builder' ),
		clear: __( 'Clear formatting', 'wee-builder' ),
		clearShort: __( 'Clear', 'wee-builder' ),
		linkPrompt: __( 'Link address (https://…)', 'wee-builder' ),
	};
}

const selectionOf = ( s ) => ( s.selectedIds && s.selectedIds.length ? s.selectedIds : s.selectedId ? [ s.selectedId ] : [] );

/**
 * @param {Object}   options
 * @param {Object}   options.store          Store.
 * @param {Object}   options.config         Normalized config.
 * @param {Object}   options.bridge         CanvasBridge.
 * @param {Function} options.getFrameRect   () => iframe DOMRect (host coordinates).
 * @param {Function} [options.getScale]     () => frame scale (canvas/frameScale.js; default 1).
 * @param {Function} [options.onContextMenu] ( { id, x, y } ) => void.
 * @param {Function} [options.onCanvasKey]   ( event-like ) => void.
 * @param {Function} [options.onLinkRequest] ( { id, href, newTab, hasLink } ) => void: the
 *                                            rich text Link button (answer with bridge.applyLink).
 * @return {Object} { onEvent( data ), zone, isDragging() }.
 */
export function createCanvasInteractions( { store, config, bridge, getFrameRect, getScale, onContextMenu, onCanvasKey, onLinkRequest } ) {
	const scale = () => ( getScale ? Number( getScale() ) || 1 : 1 );
	const { dispatch } = store;
	let session = null;
	let resizing = null;

	const startSession = ( dragged ) => {
		session = createDragSession( {
			getTree: () => store.getState().tree,
			getRects: () => bridge.getRects(),
			elementMap: config.elementMap,
			dragged,
			onIndicator: ( indicator, allowed ) => bridge.setDropIndicator( indicator, allowed ),
		} );
		bridge.setDragging( true );
		dispatch( hover( null ) );
	};

	const autoscroll = ( point ) => {
		const vp = bridge.viewport();
		if ( ! vp || ! session ) {
			return;
		}
		if ( point.y < AUTOSCROLL_EDGE ) {
			bridge.scrollBy( -AUTOSCROLL_STEP );
			session.refresh();
		} else if ( point.y > vp.h - AUTOSCROLL_EDGE ) {
			bridge.scrollBy( AUTOSCROLL_STEP );
			session.refresh();
		}
	};

	const finishSession = ( drop ) => {
		const s = session;
		session = null;
		bridge.setDragging( false );
		if ( ! s ) {
			return false;
		}
		if ( ! drop ) {
			s.cancel();
			return false;
		}
		const before = store.getState().tree;
		const action = s.end( dispatch );
		// A move onto its own place changes nothing on purpose; anything else that
		// changed nothing was refused by the reducer (depth or node limits).
		if ( action && store.getState().tree === before && action.type !== T.MOVE && action.type !== T.MOVE_MANY ) {
			dispatch( toast( __( 'This element cannot be placed here.', 'wee-builder' ), 'error' ) );
		}
		return !! action && store.getState().tree !== before;
	};

	const draggedFor = ( id ) => {
		const s = store.getState();
		const sel = selectionOf( s );
		let ids = [ id ];
		if ( sel.length > 1 && sel.includes( id ) ) {
			const top = topLevelIds( s.tree, sel );
			if ( sameParent( s.tree, top ) ) {
				ids = top;
			}
		}
		const types = ids.map( ( x ) => locate( s.tree, x )?.node.type ).filter( Boolean );
		return types.length === ids.length ? { types, ids } : null;
	};

	const toolbar = ( action, id ) => {
		const s = store.getState();
		const loc = locate( s.tree, id );
		if ( ! loc ) {
			return;
		}
		const sel = selectionOf( s );
		const many = sel.length > 1 && sel.includes( id );
		const parentId = loc.parent ? loc.parent.id : null;
		switch ( action ) {
			case 'duplicate':
				dispatch( many ? duplicateMany( sel ) : duplicate( id ) );
				break;
			case 'delete':
				dispatch( many ? removeMany( sel ) : remove( id ) );
				break;
			case 'add':
				if ( loc.node.type === 'container' ) {
					dispatch( insert( parentId, loc.index + 1, 'container' ) );
				} else {
					dispatch( select( id ) );
					dispatch( setInsertTarget( { parentId, index: loc.index + 1 } ) );
				}
				break;
			case 'add-column':
				dispatch( insert( parentId, loc.index + 1, 'column' ) );
				break;
			case 'add-into':
				dispatch( select( id ) );
				dispatch( setInsertTarget( { parentId: id, index: ( loc.node.children || [] ).length } ) );
				break;
			case 'add-column-into':
				dispatch( insert( id, ( loc.node.children || [] ).length, 'column' ) );
				break;
		}
	};

	const inline = ( data ) => {
		if ( data.phase === 'start' ) {
			dispatch( select( data.id ) );
			return;
		}
		if ( data.phase === 'link' ) {
			if ( onLinkRequest ) {
				onLinkRequest( {
					id: data.id || null,
					href: typeof data.href === 'string' ? data.href : '',
					newTab: data.newTab === true,
					hasLink: data.hasLink === true,
				} );
			} else {
				bridge.applyLink( null );
			}
			return;
		}
		if ( data.phase !== 'commit' || typeof data.field !== 'string' ) {
			return;
		}
		const node = locate( store.getState().tree, data.id )?.node;
		const element = node && config.elementMap[ node.type ];
		const field = element && element.schema.find( ( f ) => f.key === data.field );
		if ( ! field ) {
			return;
		}
		const value = field.type === 'richtext' ? sanitizeRichText( data.value ) : plainText( data.value );
		if ( value !== node.content[ data.field ] ) {
			dispatch( updateContent( data.id, { [ data.field ]: value } ) );
		}
	};

	const resize = ( data ) => {
		const s = store.getState();
		if ( data.maxWidth !== undefined ) {
			// wee-patch-1297: corner handle. null resets; one undo step per drag.
			const px = Math.round( Number( data.maxWidth ) );
			if ( data.phase === 'end' && locate( s.tree, data.id ) && ( data.maxWidth === null || px > 0 ) ) {
				dispatch( updateStyle( data.id, s.device, { maxWidth: data.maxWidth === null ? null : px + 'px' } ) );
			}
			return;
		}
		const result = columnResize( s.tree, data.id, s.device, Number( data.deltaFraction ) || 0, locate );
		if ( data.phase === 'move' ) {
			resizing = result;
			bridge.setResizePreview( result ? { widths: result.widths, label: result.label, anchor: data.id } : null );
			return;
		}
		bridge.setResizePreview( null );
		resizing = null;
		if ( data.phase === 'end' && result && result.updates.length ) {
			dispatch( updateContentMany( result.updates ) );
		}
	};

	return {
		onEvent( data ) {
			switch ( data.type ) {
				case 'select':
					dispatch( select( data.id || null, data.toggle ? 'toggle' : 'replace' ) );
					break;
				case 'hover':
					if ( ! session ) {
						dispatch( hover( data.id || null ) );
					}
					break;
				case 'contextmenu': {
					if ( ! onContextMenu ) {
						break;
					}
					const rect = getFrameRect() || { left: 0, top: 0 };
					if ( ! selectionOf( store.getState() ).includes( data.id ) ) {
						dispatch( select( data.id || null ) );
					}
					const at = frameToHost( { x: data.x, y: data.y }, rect, scale() );
					onContextMenu( { id: data.id || null, x: at.x, y: at.y } );
					break;
				}
				case 'keydown':
					if ( onCanvasKey ) {
						onCanvasKey( { ...data, target: null, preventDefault() {} } );
					}
					break;
				case 'toolbar':
					toolbar( data.action, data.id );
					break;
				case 'inline':
					inline( data );
					break;
				case 'dragstart': {
					const dragged = draggedFor( data.id );
					if ( dragged ) {
						startSession( dragged );
					}
					break;
				}
				case 'dragmove':
					if ( session ) {
						const point = { x: Number( data.x ) || 0, y: Number( data.y ) || 0 };
						session.move( point );
						autoscroll( point );
					}
					break;
				case 'dragend':
					if ( session ) {
						if ( ! data.cancelled ) {
							session.move( { x: Number( data.x ) || 0, y: Number( data.y ) || 0 } );
						}
						finishSession( ! data.cancelled );
					}
					break;
				case 'resize':
					resize( data );
					break;
			}
		},

		/** Drop zone for drags from the Elements panel (dnd/dragHub.js). */
		zone: {
			begin( drag ) {
				startSession( drag.dragged );
			},
			move( clientPoint ) {
				if ( ! session ) {
					return false;
				}
				const rect = getFrameRect();
				if ( ! rect || clientPoint.x < rect.left || clientPoint.x > rect.right || clientPoint.y < rect.top || clientPoint.y > rect.bottom ) {
					session.leave();
					return false;
				}
				const point = hostToFrame( clientPoint, rect, scale() );
				const target = session.move( point );
				autoscroll( point );
				return !! target;
			},
			end( clientPoint ) {
				if ( ! session ) {
					return false;
				}
				const allowed = this.move( clientPoint );
				return finishSession( allowed );
			},
			cancel() {
				finishSession( false );
			},
		},

		isDragging: () => !! session,
		isResizing: () => !! resizing,
	};
}
