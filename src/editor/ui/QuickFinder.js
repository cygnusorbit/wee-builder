/**
 * Quick finder (top bar search, Ctrl/Cmd+K): one search box for the elements
 * you can add, the layers on the page and the editor actions. Up/Down move,
 * Enter runs, Escape closes (Modal).
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState, Fragment } from '@wordpress/element';
import { useSelect, useDispatch, useConfig, useStore } from '../store/context';
import { insert, select, undo, redo, setDevice, toggleNavigator, toast } from '../store/actions';
import { placementFor } from '../model/placement';
import { flatten, DEVICES } from '../model/tree';
import { Modal } from './Modal';
import { deviceName } from './TopBar';

export const GROUP_LIMIT = 8;

/**
 * Plain text of a node's string content fields (tags stripped).
 *
 * @param {Object} node Node.
 * @return {string} Text.
 */
export function nodeText( node ) {
	const content = node && node.content && typeof node.content === 'object' ? node.content : {};
	return Object.keys( content )
		.map( ( key ) => ( typeof content[ key ] === 'string' ? content[ key ] : '' ) )
		.join( ' ' )
		.replace( /<[^>]*>/g, ' ' )
		.replace( /\s+/g, ' ' )
		.trim()
		.slice( 0, 200 );
}

const matches = ( query, ...parts ) => {
	const hay = parts.join( ' ' ).toLowerCase();
	return query
		.toLowerCase()
		.split( /\s+/ )
		.filter( Boolean )
		.every( ( word ) => hay.includes( word ) );
};

/**
 * The finder's rows: actions, elements to add, layers on the page.
 *
 * @param {Object}   o
 * @param {string}   o.query    Search text.
 * @param {Object[]} o.elements Element configs.
 * @param {Object}   o.tree     Document tree.
 * @param {Object}   o.elementMap type -> element.
 * @param {Object[]} o.actions  { id, label, run }.
 * @param {Function} o.onAdd    ( type ) => void.
 * @param {Function} o.onSelect ( id ) => void.
 * @return {Object[]} Rows { id, group, label, hint, run }.
 */
export function finderItems( { query, elements, tree, elementMap, actions, onAdd, onSelect } ) {
	const q = String( query || '' ).trim();
	const rows = actions.filter( ( a ) => ! q || matches( q, a.label ) ).map( ( a ) => ( { ...a, group: 'actions' } ) );
	if ( ! q ) {
		return rows;
	}
	elements
		.filter( ( e ) => matches( q, e.label, e.type ) )
		.slice( 0, GROUP_LIMIT )
		.forEach( ( e ) => rows.push( { id: 'el-' + e.type, group: 'elements', label: e.label, hint: __( 'Add', 'wee-builder' ), run: () => onAdd( e.type ) } ) );
	flatten( tree )
		.filter( ( { node } ) => matches( q, ( elementMap[ node.type ] || {} ).label || node.type, nodeText( node ) ) )
		.slice( 0, GROUP_LIMIT )
		.forEach( ( { node } ) => {
			const label = ( elementMap[ node.type ] || {} ).label || node.type;
			rows.push( { id: 'node-' + node.id, group: 'layers', label, hint: nodeText( node ).slice( 0, 48 ), run: () => onSelect( node.id ) } );
		} );
	return rows;
}

const GROUP_LABELS = () => ( {
	actions: __( 'Actions', 'wee-builder' ),
	elements: __( 'Add element', 'wee-builder' ),
	layers: __( 'On this page', 'wee-builder' ),
} );

export function QuickFinder( { onClose, onLibrary, onSaveTemplate, win } ) {
	const config = useConfig();
	const dispatch = useDispatch();
	const store = useStore();
	const tree = useSelect( ( s ) => s.tree );
	const viewUrl = useSelect( ( s ) => s.viewUrl ) || config.viewUrl;
	const [ query, setQuery ] = useState( '' );
	const [ active, setActive ] = useState( 0 );

	const onAdd = ( type ) => {
		const state = store.getState();
		const place = placementFor( state.tree, state.selectedId, config.elementMap, type );
		if ( ! place ) {
			dispatch( toast( __( 'This element cannot be added here.', 'wee-builder' ), 'error' ) );
			return;
		}
		dispatch( insert( place.parentId, place.index, place.node ) );
	};

	const actions = [
		{ id: 'undo', label: __( 'Undo', 'wee-builder' ), run: () => dispatch( undo() ) },
		{ id: 'redo', label: __( 'Redo', 'wee-builder' ), run: () => dispatch( redo() ) },
		{ id: 'navigator', label: __( 'Toggle Navigator', 'wee-builder' ), run: () => dispatch( toggleNavigator() ) },
		...DEVICES.map( ( d ) => ( { id: 'device-' + d, label: sprintf( /* translators: %s: device name */ __( 'Preview on %s', 'wee-builder' ), deviceName( d ) ), run: () => dispatch( setDevice( d ) ) } ) ),
	];
	if ( onLibrary ) {
		actions.push( { id: 'library', label: __( 'Open Library', 'wee-builder' ), run: onLibrary } );
	}
	if ( onSaveTemplate ) {
		actions.push( { id: 'template', label: __( 'Save page as template', 'wee-builder' ), run: onSaveTemplate } );
	}
	if ( viewUrl ) {
		actions.push( { id: 'view', label: __( 'View Page', 'wee-builder' ), run: () => ( win || window ).open( viewUrl, '_blank', 'noopener' ) } );
	}

	const rows = finderItems( {
		query,
		elements: config.elements || [],
		tree,
		elementMap: config.elementMap,
		actions,
		onAdd,
		onSelect: ( id ) => dispatch( select( id ) ),
	} );
	const at = Math.min( active, Math.max( rows.length - 1, 0 ) );
	const labels = GROUP_LABELS();

	const choose = ( row ) => {
		if ( ! row ) {
			return;
		}
		onClose();
		row.run();
	};

	const onKeyDown = ( event ) => {
		if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
			event.preventDefault();
			const step = event.key === 'ArrowDown' ? 1 : -1;
			setActive( rows.length ? ( at + step + rows.length ) % rows.length : 0 );
		} else if ( event.key === 'Enter' ) {
			event.preventDefault();
			choose( rows[ at ] );
		}
	};

	let lastGroup = '';
	return (
		<Modal title={ __( 'Quick finder', 'wee-builder' ) } onClose={ onClose } className="wee-modal--finder">
			<input
				className="wee-input wee-finder__input"
				type="search"
				data-autofocus
				role="combobox"
				aria-expanded="true"
				aria-controls="wee-finder-list"
				aria-activedescendant={ rows[ at ] ? 'wee-finder-' + rows[ at ].id : undefined }
				aria-label={ __( 'Search elements, layers and actions', 'wee-builder' ) }
				placeholder={ __( 'Search elements, layers and actions', 'wee-builder' ) }
				value={ query }
				onChange={ ( event ) => {
					setQuery( event.target.value );
					setActive( 0 );
				} }
				onKeyDown={ onKeyDown }
			/>
			<ul id="wee-finder-list" className="wee-finder__list" role="listbox">
				{ rows.map( ( row, i ) => {
					const heading = row.group !== lastGroup ? <li role="presentation" className="wee-finder__group">{ labels[ row.group ] }</li> : null;
					lastGroup = row.group;
					return (
						<Fragment key={ row.id }>
							{ heading }
							<li
								id={ 'wee-finder-' + row.id }
								role="option"
								aria-selected={ i === at ? 'true' : 'false' }
								className={ 'wee-finder__item' + ( i === at ? ' is-active' : '' ) }
								onMouseMove={ () => i !== at && setActive( i ) }
								onClick={ () => choose( row ) }
							>
								<span className="wee-finder__label">{ row.label }</span>
								{ row.hint ? <span className="wee-finder__hint">{ row.hint }</span> : null }
							</li>
						</Fragment>
					);
				} ) }
			</ul>
			{ rows.length === 0 ? <p className="wee-finder__empty">{ __( 'Nothing found.', 'wee-builder' ) }</p> : null }
		</Modal>
	);
}

export default QuickFinder;
