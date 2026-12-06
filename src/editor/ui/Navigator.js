/**
 * Navigator: the document as a tree (role=tree). Click selects
 * (Shift/Ctrl/Cmd-click adds to the selection), the chevron expands /
 * collapses, each row has hide (on the current device), duplicate and
 * delete buttons, a right click opens the context menu, and rows can be
 * dragged to reorder or move nodes (pointer events; the drop target comes
 * from the shared model/dropTarget.js on the rows' rectangles, vertical
 * axis; the hierarchy rules of the reducer apply). Near the top or bottom
 * edge of the Navigator a drag scrolls it (dnd/autoScroll.js, P5).
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState, useRef } from '@wordpress/element';
import { useSelect, useDispatch, useConfig, useStore } from '../store/context';
import { select, hover, duplicate, remove, updateAdvanced, toggleNavigator } from '../store/actions';
import { locate } from '../model/tree';
import { sameParent, topLevelIds } from '../model/selection';
import { createDragSession } from '../dnd/dragSession';
import { startPointerDrag, markDragged, wasDragged } from '../dnd/pointerDrag';
import { createAutoScroller } from '../dnd/autoScroll';
import { elementIcon } from '../icons/element-icons';
import { uiIcon } from '../icons/ui-icons';

const selectionOf = ( s ) => ( s.selectedIds && s.selectedIds.length ? s.selectedIds : s.selectedId ? [ s.selectedId ] : [] );

/**
 * What a drag starting on `id` moves: the selection when `id` is in it and
 * its top-level nodes share a parent, else `id` alone.
 *
 * @param {Object} state Store state.
 * @param {string} id    Node id.
 * @return {Object|null} dragged.
 */
export function navDragged( state, id ) {
	const sel = selectionOf( state );
	let ids = [ id ];
	if ( sel.length > 1 && sel.includes( id ) ) {
		const top = topLevelIds( state.tree, sel );
		if ( sameParent( state.tree, top ) ) {
			ids = top;
		}
	}
	const types = ids.map( ( x ) => locate( state.tree, x )?.node.type ).filter( Boolean );
	return types.length === ids.length ? { types, ids } : null;
}

function Row( { node, depth, collapsed, onToggle, onDragStart, onContextMenu } ) {
	const config = useConfig();
	const dispatch = useDispatch();
	const selectedId = useSelect( ( s ) => s.selectedId );
	const selectedIds = useSelect( ( s ) => s.selectedIds );
	const device = useSelect( ( s ) => s.device );
	const element = config.elementMap[ node.type ];
	const label = element ? element.label : node.type;
	const kids = Array.isArray( node.children ) ? node.children : [];
	const open = ! collapsed.has( node.id );
	const hideOn = Array.isArray( node.advanced?.hideOn ) ? node.advanced.hideOn : [];
	const hidden = hideOn.includes( device );
	const isSelected = selectedId === node.id || ( Array.isArray( selectedIds ) && selectedIds.includes( node.id ) );

	return (
		<li
			role="treeitem"
			aria-level={ depth }
			aria-selected={ isSelected ? 'true' : 'false' }
			aria-expanded={ kids.length ? ( open ? 'true' : 'false' ) : undefined }
			data-wee-id={ node.id }
			className={ 'wee-nav__item' + ( isSelected ? ' is-selected' : '' ) + ( hidden ? ' is-hidden' : '' ) }
		>
			<div
				className="wee-nav__row"
				style={ { paddingInlineStart: ( depth - 1 ) * 14 + 'px' } }
				onMouseEnter={ () => dispatch( hover( node.id ) ) }
				onMouseLeave={ () => dispatch( hover( null ) ) }
				onContextMenu={ ( e ) => {
					if ( onContextMenu ) {
						e.preventDefault();
						onContextMenu( node.id, e.clientX, e.clientY );
					}
				} }
			>
				{ kids.length ? (
					<button
						type="button"
						className={ 'wee-nav__chevron' + ( open ? ' is-open' : '' ) }
						aria-label={ open ? __( 'Collapse', 'wee-builder' ) : __( 'Expand', 'wee-builder' ) }
						onClick={ () => onToggle( node.id ) }
					>
						{ uiIcon( 'chevron' ) }
					</button>
				) : (
					<span className="wee-nav__spacer" />
				) }
				<button
					type="button"
					className="wee-nav__label"
					onPointerDown={ ( e ) => onDragStart( e, node.id ) }
					onClick={ ( e ) => {
						if ( ! wasDragged( e.currentTarget ) ) {
							dispatch( select( node.id, e.shiftKey || e.ctrlKey || e.metaKey ? 'toggle' : 'replace' ) );
						}
					} }
				>
					{ elementIcon( element ? element.icon : node.type ) }
					<span>{ label }</span>
				</button>
				<button
					type="button"
					className="wee-nav__action"
					aria-pressed={ hidden ? 'true' : 'false' }
					aria-label={ sprintf( /* translators: 1: element, 2: device */ __( 'Hide %1$s on %2$s', 'wee-builder' ), label, device ) }
					onClick={ () =>
						dispatch( updateAdvanced( node.id, { hideOn: hidden ? hideOn.filter( ( d ) => d !== device ) : [ ...hideOn, device ] } ) )
					}
				>
					{ uiIcon( hidden ? 'eyeOff' : 'eye' ) }
				</button>
				<button type="button" className="wee-nav__action" aria-label={ sprintf( /* translators: %s: element name */ __( 'Duplicate %s', 'wee-builder' ), label ) } onClick={ () => dispatch( duplicate( node.id ) ) }>
					{ uiIcon( 'copy' ) }
				</button>
				<button type="button" className="wee-nav__action" aria-label={ sprintf( /* translators: %s: element name */ __( 'Delete %s', 'wee-builder' ), label ) } onClick={ () => dispatch( remove( node.id ) ) }>
					{ uiIcon( 'trash' ) }
				</button>
			</div>
			{ kids.length && open ? (
				<ul role="group" className="wee-nav__group">
					{ kids.map( ( child ) => (
						<Row
							key={ child.id }
							node={ child }
							depth={ depth + 1 }
							collapsed={ collapsed }
							onToggle={ onToggle }
							onDragStart={ onDragStart }
							onContextMenu={ onContextMenu }
						/>
					) ) }
				</ul>
			) : null }
		</li>
	);
}

export function Navigator( { onContextMenu } ) {
	const config = useConfig();
	const store = useStore();
	const tree = useSelect( ( s ) => s.tree );
	const dispatch = useDispatch();
	const [ collapsed, setCollapsed ] = useState( () => new Set() );
	const [ line, setLine ] = useState( null );
	const list = useRef( null );
	const pane = useRef( null );

	const rowRects = () =>
		Array.from( list.current ? list.current.querySelectorAll( 'li[data-wee-id]' ) : [] ).map( ( li ) => {
			const r = li.getBoundingClientRect();
			return { id: li.getAttribute( 'data-wee-id' ), x: r.left, y: r.top, w: r.width, h: r.height };
		} );

	const onDragStart = ( event, id ) => {
		const el = event.currentTarget;
		let session = null;
		const scroller = createAutoScroller( {
			getElement: () => pane.current,
			// The rows moved under the pointer: read their boxes again and
			// compute the target for the same pointer.
			onScroll: ( p ) => {
				if ( session && p ) {
					session.refresh();
					session.move( p );
				}
			},
			win: el.ownerDocument ? el.ownerDocument.defaultView : null,
		} );
		startPointerDrag( event, {
			onStart: () => {
				const dragged = navDragged( store.getState(), id );
				if ( dragged ) {
					session = createDragSession( {
						getTree: () => store.getState().tree,
						getRects: rowRects,
						elementMap: config.elementMap,
						dragged,
						axis: 'y',
						onIndicator: ( indicator, allowed ) => setLine( indicator ? { ...indicator, allowed } : allowed ? null : { denied: true } ),
					} );
				}
			},
			onMove: ( p ) => {
				if ( session ) {
					session.move( p );
					scroller.update( p );
				}
			},
			onEnd: ( p ) => {
				scroller.stop();
				markDragged( el );
				if ( session ) {
					session.move( p );
					session.end( dispatch );
				}
				setLine( null );
			},
			onCancel: () => {
				scroller.stop();
				markDragged( el );
				if ( session ) {
					session.cancel();
				}
				setLine( null );
			},
		} );
	};

	const openMenu = onContextMenu
		? ( id, x, y ) => {
				if ( ! selectionOf( store.getState() ).includes( id ) ) {
					dispatch( select( id ) );
				}
				onContextMenu( { id, x, y } );
		  }
		: null;
	const onToggle = ( id ) =>
		setCollapsed( ( prev ) => {
			const next = new Set( prev );
			if ( next.has( id ) ) {
				next.delete( id );
			} else {
				next.add( id );
			}
			return next;
		} );
	return (
		<aside ref={ pane } className="wee-navigator" aria-label={ __( 'Navigator', 'wee-builder' ) }>
			<div className="wee-navigator__head">
				<h2 className="wee-panel__heading">{ __( 'Navigator', 'wee-builder' ) }</h2>
				<button type="button" className="wee-icon-button" aria-label={ __( 'Close navigator', 'wee-builder' ) } onClick={ () => dispatch( toggleNavigator( false ) ) }>
					{ uiIcon( 'close' ) }
				</button>
			</div>
			{ tree.root.length ? (
				<ul ref={ list } role="tree" aria-multiselectable="true" className={ 'wee-nav' + ( line && line.denied ? ' is-drop-denied' : '' ) } aria-label={ __( 'Page structure', 'wee-builder' ) }>
					{ tree.root.map( ( node ) => (
						<Row
							key={ node.id }
							node={ node }
							depth={ 1 }
							collapsed={ collapsed }
							onToggle={ onToggle }
							onDragStart={ onDragStart }
							onContextMenu={ openMenu }
						/>
					) ) }
				</ul>
			) : (
				<p className="wee-panel__empty">{ __( 'The page is empty.', 'wee-builder' ) }</p>
			) }
			{ line && ! line.denied ? (
				<div
					className={ 'wee-nav__drop wee-nav__drop--' + ( line.kind === 'inside' ? 'inside' : 'line' ) }
					aria-hidden="true"
					style={
						line.kind === 'inside'
							? { left: line.x + 'px', top: line.y + 'px', width: line.w + 'px', height: line.h + 'px' }
							: { left: line.x + 'px', top: line.y - 1 + 'px', width: line.length + 'px' }
					}
				/>
			) : null }
		</aside>
	);
}

export default Navigator;
