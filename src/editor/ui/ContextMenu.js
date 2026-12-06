/**
 * Right-click menu for a node (canvas or Navigator): Duplicate, Delete,
 * Copy, Paste, Move up, Move down, Select parent, "Hide on <device>" (a
 * slide toggle) and Save as template (P4b: opens the save dialog for the
 * node's container, through onSaveTemplate( id )). Duplicate,
 * Delete and Copy act on the whole selection when the node is part of it.
 * Closes on Escape, on a click outside and after an action; Up/Down move
 * the focus between items.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useRef } from '@wordpress/element';
import { useConfig, useDispatch, useSelect } from '../store/context';
import { duplicate, duplicateMany, remove, removeMany, move, select, updateAdvancedMany } from '../store/actions';
import { locate } from '../model/tree';
import { siblingMove } from '../model/selection';
import { sectionFor } from '../templates/model';
import { SlideToggle } from './SlideToggle';
import { deviceName } from './TopBar';

const selectionOf = ( s ) => ( s.selectedIds && s.selectedIds.length ? s.selectedIds : s.selectedId ? [ s.selectedId ] : [] );

// The hint (shortcut or note) is drawn by CSS from data-hint, so the item's text is just its label.
function Item( { label, onClick, disabled, hint } ) {
	return (
		<button type="button" role="menuitem" className="wee-context-menu__item" data-hint={ hint || undefined } disabled={ disabled } onClick={ onClick }>
			{ label }
		</button>
	);
}

export function ContextMenu( { menu, onClose, clipboard, onSaveTemplate } ) {
	const dispatch = useDispatch();
	const canUseTemplates = useConfig().templates.canUse;
	const tree = useSelect( ( s ) => s.tree );
	const device = useSelect( ( s ) => s.device );
	// Primitive/stable selects only (a new array each time would re-render forever).
	const selectedId = useSelect( ( s ) => s.selectedId );
	const selectedIds = useSelect( ( s ) => s.selectedIds );
	const selection = selectionOf( { selectedId, selectedIds } );
	const ref = useRef( null );

	useEffect( () => {
		if ( ! menu ) {
			return undefined;
		}
		const first = ref.current && ref.current.querySelector( 'button:not([disabled])' );
		if ( first ) {
			first.focus();
		}
		const doc = ref.current ? ref.current.ownerDocument : document;
		const onDown = ( e ) => {
			if ( ref.current && ! ref.current.contains( e.target ) ) {
				onClose();
			}
		};
		doc.addEventListener( 'mousedown', onDown );
		return () => doc.removeEventListener( 'mousedown', onDown );
	}, [ menu, onClose ] );

	const loc = menu && menu.id ? locate( tree, menu.id ) : null;
	if ( ! loc ) {
		return null;
	}
	const id = menu.id;
	const ids = selection.length > 1 && selection.includes( id ) ? selection : [ id ];
	const many = ids.length > 1;
	const up = siblingMove( tree, id, -1 );
	const down = siblingMove( tree, id, 1 );
	const hideOn = Array.isArray( loc.node.advanced?.hideOn ) ? loc.node.advanced.hideOn : [];
	const hidden = hideOn.includes( device );
	const run = ( action ) => {
		dispatch( action );
		onClose();
	};
	const mod = /Mac|iPhone|iPad/.test( typeof navigator !== 'undefined' ? navigator.platform || '' : '' ) ? '⌘' : 'Ctrl+';

	const onKeyDown = ( e ) => {
		if ( e.key === 'Escape' ) {
			e.stopPropagation();
			onClose();
			return;
		}
		if ( e.key !== 'ArrowDown' && e.key !== 'ArrowUp' ) {
			return;
		}
		e.preventDefault();
		const items = Array.from( ref.current.querySelectorAll( 'button:not([disabled])' ) );
		const at = items.indexOf( ref.current.ownerDocument.activeElement );
		const next = items[ ( at + ( e.key === 'ArrowDown' ? 1 : -1 ) + items.length ) % items.length ];
		if ( next ) {
			next.focus();
		}
	};

	return (
		<div
			ref={ ref }
			className="wee-context-menu"
			role="menu"
			aria-label={ __( 'Element actions', 'wee-builder' ) }
			style={ { left: menu.x + 'px', top: menu.y + 'px' } }
			onKeyDown={ onKeyDown }
		>
			<Item label={ __( 'Duplicate', 'wee-builder' ) } hint={ mod + 'D' } onClick={ () => run( many ? duplicateMany( ids ) : duplicate( id ) ) } />
			<Item label={ __( 'Delete', 'wee-builder' ) } hint={ __( 'Del', 'wee-builder' ) } onClick={ () => run( many ? removeMany( ids ) : remove( id ) ) } />
			<div className="wee-context-menu__sep" role="separator" />
			<Item
				label={ __( 'Copy', 'wee-builder' ) }
				hint={ mod + 'C' }
				disabled={ ! clipboard }
				onClick={ () => {
					clipboard.copyFromMenu();
					onClose();
				} }
			/>
			<Item
				label={ __( 'Paste', 'wee-builder' ) }
				hint={ mod + 'V' }
				disabled={ ! clipboard }
				onClick={ () => {
					onClose();
					clipboard.pasteFromMenu();
				} }
			/>
			<div className="wee-context-menu__sep" role="separator" />
			<Item label={ __( 'Move up', 'wee-builder' ) } hint="Alt+↑" disabled={ ! up } onClick={ () => run( move( up.id, up.parentId, up.index ) ) } />
			<Item label={ __( 'Move down', 'wee-builder' ) } hint="Alt+↓" disabled={ ! down } onClick={ () => run( move( down.id, down.parentId, down.index ) ) } />
			<Item label={ __( 'Select parent', 'wee-builder' ) } hint="Alt+←" disabled={ ! loc.parent } onClick={ () => run( select( loc.parent.id ) ) } />
			<div className="wee-context-menu__sep" role="separator" />
			<div className="wee-context-menu__toggle" role="none">
				<SlideToggle
					label={ sprintf( /* translators: %s: device name */ __( 'Hide on %s', 'wee-builder' ), deviceName( device ) ) }
					checked={ hidden }
					onChange={ ( on ) => dispatch( updateAdvancedMany( ids, { hide: { device, on } } ) ) }
				/>
			</div>
			<Item
				label={ __( 'Save as template', 'wee-builder' ) }
				disabled={ ! canUseTemplates || typeof onSaveTemplate !== 'function' || ! sectionFor( tree, id ) }
				onClick={ () => {
					onClose();
					onSaveTemplate( id );
				} }
			/>
		</div>
	);
}

export default ContextMenu;
