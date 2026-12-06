/**
 * Elements tab: layout presets, a search box and the elements grouped by
 * category. A click inserts the element (model/placement.js: into the
 * selected column, the last column of a selected container, after a
 * selected element, otherwise at the end of the page in a new container
 * with a 1/1 column); after a "+" button on the canvas it goes to that
 * insert target instead. Tiles and presets can also be dragged onto the
 * canvas (pointer events, dnd/dragHub.js).
 *
 * Two sub-tabs (P4b): "Elements" (the above) and "Templates" (the template
 * library, ui/templates/TemplatesPanel.js). The open sub-tab is kept by the
 * parent Panel (props view/onView) so it survives switching panel tabs.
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
import { Tabs } from './Tabs';
import { TemplatesPanel } from './templates/TemplatesPanel';

const CATEGORY_ORDER = [ 'layout', 'basic', 'media', 'site' ];

export function categoryLabel( category ) {
	const labels = {
		layout: __( 'Layout', 'wee-builder' ),
		basic: __( 'Basic', 'wee-builder' ),
		media: __( 'Media', 'wee-builder' ),
		site: __( 'Site', 'wee-builder' ),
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
		} );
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
			<section className="wee-elements__section">
				<h2 className="wee-panel__heading">{ __( 'Layouts', 'wee-builder' ) }</h2>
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
			</section>
			<input
				className="wee-input wee-elements__search"
				type="search"
				placeholder={ __( 'Search elements', 'wee-builder' ) }
				aria-label={ __( 'Search elements', 'wee-builder' ) }
				value={ query }
				onChange={ ( e ) => setQuery( e.target.value ) }
			/>
			{ groupElements( config.elements, query ).map( ( group ) => (
				<section key={ group.category } className="wee-elements__section">
					<h2 className="wee-panel__heading">{ categoryLabel( group.category ) }</h2>
					<div className="wee-elements__grid">
						{ group.elements.map( ( el ) => (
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
						) ) }
					</div>
				</section>
			) ) }
		</div>
	);
}

export const ELEMENTS_VIEWS = [ 'elements', 'templates' ];

/**
 * @param {Object}   props
 * @param {string}   [props.view]   'elements' (default) or 'templates'.
 * @param {Function} [props.onView] Called with the new view (else kept locally).
 */
export function ElementsPanel( { view, onView } ) {
	const [ own, setOwn ] = useState( 'elements' );
	// No Templates sub-tab for users without the templates capability (P5).
	const canUseTemplates = useConfig().templates.canUse;
	// A "+" insert target is chosen from the element tiles.
	const insertTarget = useSelect( ( s ) => s.insertTarget );
	const chosen = ELEMENTS_VIEWS.includes( view ) ? view : own;
	const current = insertTarget || ! canUseTemplates ? 'elements' : chosen;
	const change = typeof onView === 'function' ? onView : setOwn;
	return (
		<div className="wee-elements-panel">
			<Tabs
				label={ __( 'Elements library', 'wee-builder' ) }
				idPrefix="wee-library"
				active={ current }
				onChange={ change }
				tabs={ [
					{ key: 'elements', label: __( 'Elements', 'wee-builder' ) },
					...( canUseTemplates ? [ { key: 'templates', label: __( 'Templates', 'wee-builder' ) } ] : [] ),
				] }
			/>
			<div id="wee-library-panel" role="tabpanel" aria-labelledby={ 'wee-library-tab-' + current } className="wee-elements-panel__body">
				{ current === 'templates' ? <TemplatesPanel /> : <ElementsLibrary /> }
			</div>
		</div>
	);
}

export default ElementsPanel;
