/**
 * Elements tab: layout presets, a search box and the elements grouped by
 * category. A click inserts the element (model/placement.js: into the
 * selected column, the last column of a selected container, after a
 * selected element, otherwise at the end of the page in a new container
 * with a 1/1 column); after a "+" button on the canvas it goes to that
 * insert target instead. Tiles and presets can also be dragged onto the
 * canvas (pointer events, dnd/dragHub.js).
 *
 * Templates live in the Library modal (top bar, ui/templates/LibraryModal.js).
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useSelect, useDispatch, useConfig, useStore } from '../store/context';
import { insert, insertPreset, toast, setInsertTarget } from '../store/actions';
import { placementFor, presetIndex } from '../model/placement';
import { locate } from '../model/tree';
import { PRESETS } from '../model/layoutPresets';
import { elementIcon } from '../icons/element-icons';
import { useDragHub } from '../dnd/dragHub';
import { startPointerDrag, markDragged, wasDragged } from '../dnd/pointerDrag';

const CATEGORY_ORDER = [ 'layout', 'basic', 'media', 'widgets', 'site' ];

// Collapsed group keys, remembered between visits (patch 312).
// Elements that also appear in the WordPress group, as in Elementor; they keep their own group too. wee-patch-889
export const ALSO_IN_WORDPRESS = [ 'image', 'text', 'audio', 'gallery', 'video', 'tag-cloud', 'search', 'nav-menu' ];

const COLLAPSE_KEY = 'wee-builder-elements-collapsed';

export function readCollapsed() {
	try {
		const list = JSON.parse( window.localStorage.getItem( COLLAPSE_KEY ) || '[]' );
		return Array.isArray( list ) ? list.filter( ( k ) => typeof k === 'string' ) : [];
	} catch ( e ) {
		return [];
	}
}

function writeCollapsed( list ) {
	try {
		window.localStorage.setItem( COLLAPSE_KEY, JSON.stringify( list ) );
	} catch ( e ) {
		// Blocked storage: the groups just reopen next time.
	}
}

function SectionHeading( { label, controls, open, locked, onToggle } ) {
	return (
		<h2 className="wee-panel__heading">
			<button
				type="button"
				className="wee-elements__toggle"
				aria-expanded={ open }
				aria-controls={ controls }
				disabled={ locked }
				onClick={ onToggle }
			>
				<span>{ label }</span>
				<svg className="wee-elements__chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
					<polyline points="2.5 4.5 6 8 9.5 4.5" />
				</svg>
			</button>
		</h2>
	);
}

export function categoryLabel( category ) {
	const labels = {
		layout: __( 'Layout', 'wee-builder' ),
		basic: __( 'Basic', 'wee-builder' ),
		media: __( 'Media', 'wee-builder' ),
		site: __( 'Site', 'wee-builder' ),
		widgets: __( 'Widgets', 'wee-builder' ),
		wordpress: __( 'WordPress', 'wee-builder' ),
	};
	return labels[ category ] || category.charAt( 0 ).toUpperCase() + category.slice( 1 );
}

export function groupElements( elements, query ) {
	const q = String( query || '' ).trim().toLowerCase();
	const groups = {};
	elements
		.filter( ( e ) => ! q || e.label.toLowerCase().includes( q ) || e.type.includes( q ) )
		.forEach( ( e ) => {
			( groups[ e.category ] = groups[ e.category ] || [] ).push( e );
			if ( e.category !== 'wordpress' && ALSO_IN_WORDPRESS.includes( e.type ) ) {
				( groups.wordpress = groups.wordpress || [] ).push( e );
			}
		} );
	if ( groups.wordpress ) {
		groups.wordpress.sort( ( a, b ) => a.label.localeCompare( b.label ) );
	}
	const rank = ( c ) => ( CATEGORY_ORDER.includes( c ) ? CATEGORY_ORDER.indexOf( c ) : CATEGORY_ORDER.length );
	return Object.keys( groups )
		.sort( ( a, b ) => rank( a ) - rank( b ) || a.localeCompare( b ) )
		.map( ( category ) => ( { category, elements: groups[ category ] } ) );
}

function PresetPreview( { columns } ) {
	return (
		<span className="wee-preset__preview" aria-hidden="true">
			{ columns.map( ( f, i ) => {
				const [ n, d ] = f.split( '_' ).map( Number );
				return <span key={ i } className="wee-preset__col" style={ { flexGrow: n / d } } />;
			} ) }
		</span>
	);
}

function ElementsLibrary() {
	const config = useConfig();
	const dispatch = useDispatch();
	const store = useStore();
	const hub = useDragHub();
	const tree = useSelect( ( s ) => s.tree );
	const selectedId = useSelect( ( s ) => s.selectedId );
	const insertTarget = useSelect( ( s ) => s.insertTarget );
	const [ query, setQuery ] = useState( '' );
	const [ collapsed, setCollapsed ] = useState( readCollapsed );
	const searching = query.trim() !== '';
	const isOpen = ( key ) => searching || ! collapsed.includes( key );
	const toggle = ( key ) => {
		const next = collapsed.includes( key ) ? collapsed.filter( ( k ) => k !== key ) : [ ...collapsed, key ];
		setCollapsed( next );
		writeCollapsed( next );
	};
	const presets = config.presets.length ? config.presets : PRESETS;

	const add = ( type ) => {
		if ( insertTarget ) {
			const before = store.getState().tree;
			dispatch( insert( insertTarget.parentId, insertTarget.index, type ) );
			if ( store.getState().tree !== before ) {
				return;
			}
			dispatch( setInsertTarget( null ) );
		}
		const place = placementFor( tree, selectedId, config.elementMap, type );
		if ( ! place ) {
			dispatch( toast( __( 'This element cannot be added here.', 'wee-builder' ), 'error' ) );
			return;
		}
		dispatch( insert( place.parentId, place.index, place.node ) );
	};

	const addPreset = ( key ) => {
		dispatch( insertPreset( key, presetIndex( tree, selectedId ) ) );
	};

	// Pointer drag from a tile or preset onto the canvas.
	const dragFrom = ( event, dragged, label ) => {
		if ( ! hub ) {
			return;
		}
		const el = event.currentTarget;
		startPointerDrag( event, {
			onStart: ( p ) => hub.begin( { dragged, label }, p ),
			onMove: ( p ) => hub.move( p ),
			onEnd: ( p ) => {
				markDragged( el );
				hub.end( p );
			},
			onCancel: () => {
				markDragged( el );
				hub.cancel();
			},
		} );
	};

	const targetLabel = () => {
		const parent = insertTarget && insertTarget.parentId ? locate( tree, insertTarget.parentId )?.node : null;
		const element = parent && config.elementMap[ parent.type ];
		return element ? element.label : __( 'Page', 'wee-builder' );
	};

	const tiles = ( group ) => // wee-patch-884
						group.elements.map( ( el ) => (
							<button
								key={ el.type }
								type="button"
								className="wee-element-tile"
								data-type={ el.type }
								onPointerDown={ ( e ) => dragFrom( e, { types: [ el.type ], isNew: true }, el.label ) }
								onClick={ ( e ) => ! wasDragged( e.currentTarget ) && add( el.type ) }
							>
								{ elementIcon( el.icon ) }
								<span>{ el.label }</span>
							</button>
						) );

	const renderGroup = ( group ) => ( // wee-patch-883
				<section key={ group.category } className="wee-elements__section">
					<SectionHeading label={ categoryLabel( group.category ) } controls={ 'wee-elements-sec-' + group.category } open={ isOpen( group.category ) } locked={ searching } onToggle={ () => toggle( group.category ) } />
					<div className="wee-elements__grid" id={ 'wee-elements-sec-' + group.category } hidden={ ! isOpen( group.category ) }>
						{ tiles( group ) }
					</div>
				</section>
	);

	const groups = groupElements( config.elements, query );
	const layoutGroups = groups.filter( ( g ) => g.category === 'layout' );
	const otherGroups = groups.filter( ( g ) => g.category !== 'layout' );

	return (
		<div className="wee-elements">
			{ insertTarget ? (
				<div className="wee-elements__target" role="status">
					<span>
						{ __( 'Click an element to add it to:', 'wee-builder' ) } <strong>{ targetLabel() }</strong>
					</span>
					<button type="button" className="wee-button" onClick={ () => dispatch( setInsertTarget( null ) ) }>
						{ __( 'Cancel', 'wee-builder' ) }
					</button>
				</div>
			) : null }
			<input // wee-patch-887
				className="wee-input wee-elements__search"
				type="search"
				placeholder={ __( 'Search elements', 'wee-builder' ) }
				aria-label={ __( 'Search elements', 'wee-builder' ) }
				value={ query }
				onChange={ ( e ) => setQuery( e.target.value ) }
			/>
			<section className="wee-elements__section">
				<SectionHeading label={ __( 'Layout', 'wee-builder' ) } controls="wee-elements-sec-layouts" open={ isOpen( 'layouts' ) } locked={ searching } onToggle={ () => toggle( 'layouts' ) } />
				<div id="wee-elements-sec-layouts" hidden={ ! isOpen( 'layouts' ) }>
				<div className="wee-presets">
					{ presets.map( ( p ) => (
						<button
							key={ p.key }
							type="button"
							className="wee-preset"
							aria-label={ __( 'Add layout', 'wee-builder' ) + ' ' + p.label }
							title={ p.label }
							onPointerDown={ ( e ) => dragFrom( e, { types: [ 'container' ], isNew: true, preset: p.key, rootOnly: true }, p.label ) }
							onClick={ ( e ) => ! wasDragged( e.currentTarget ) && addPreset( p.key ) }
						>
							<PresetPreview columns={ p.columns } />
						</button>
					) ) }
				</div>
				{ layoutGroups.map( ( group ) => (
					<div key={ group.category } className="wee-elements__grid">
						{ tiles( group ) }
					</div>
				) ) }
				</div>
			</section>
			{ otherGroups.map( renderGroup ) }
		</div>
	);
}

export function ElementsPanel() {
	return (
		<div className="wee-elements-panel">
			<div id="wee-library-panel" className="wee-elements-panel__body">
				<ElementsLibrary />
			</div>
		</div>
	);
}

export default ElementsPanel;
