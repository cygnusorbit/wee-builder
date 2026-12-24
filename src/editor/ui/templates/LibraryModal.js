/**
 * The template Library (Elementor's layout): a modal with the tabs
 * Blocks | Pages | Templates. Blocks and Pages are the bundled starters
 * (sections and whole pages): a Category filter, My Favorites, search and a
 * grid of cards (rendered thumbnail; hover shows a preview button and
 * Insert; a heart marks a favourite). Templates is the site's saved
 * templates as rows (title, type, date, Insert, Delete) with search. The
 * header has Sync library, Import (a template file) and Save (the page as a
 * template), and Close. Each saved template can be exported to a file.
 * Insert closes the library. Favourites are kept in this browser.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import { useTemplates } from '../../templates/context';
import { readFavorites, writeFavorites, toggled } from '../../templates/favorites';
import { Modal, ConfirmDialog } from '../Modal';
import { Dropdown } from '../fields/Dropdown';
import { SlideToggle } from '../SlideToggle';
import { uiIcon } from '../../icons/ui-icons';
import { TemplateThumb } from './TemplateThumb';
import { SaveTemplateDialog } from './SaveTemplateDialog';
import { useTemplateActions } from './useTemplateActions';

export const LIBRARY_TABS = [ 'blocks', 'pages', 'templates' ];

const tabLabel = ( key ) => ( { blocks: __( 'Blocks', 'wee-builder' ), pages: __( 'Pages', 'wee-builder' ), templates: __( 'Templates', 'wee-builder' ) }[ key ] );
const kindLabel = ( kind ) => ( kind === 'page' ? __( 'Page', 'wee-builder' ) : __( 'Section', 'wee-builder' ) );

/** Items of a tab, narrowed by category, favourites and the search text. */
export function filterItems( items, { category = '', favoritesOnly = false, favorites = [], query = '' } ) {
	const needle = query.trim().toLowerCase();
	return items.filter(
		( t ) =>
			( ! category || t.category === category ) &&
			( ! favoritesOnly || favorites.includes( String( t.id ) ) ) &&
			( ! needle || String( t.title ).toLowerCase().includes( needle ) || String( t.category || '' ).toLowerCase().includes( needle ) )
	);
}

function Card( { template, library, favorite, onFavorite, onPreview, onInsert, busy } ) {
	return (
		<li className="wee-lib-card" data-template={ String( template.id ) }>
			<div className="wee-lib-card__body">
				<TemplateThumb template={ template } library={ library } />
				<button type="button" className="wee-lib-card__preview" aria-label={ sprintf( /* translators: %s: template name */ __( 'Preview %s', 'wee-builder' ), template.title ) } onClick={ () => onPreview( template ) }>
					{ uiIcon( 'zoom' ) }
				</button>
			</div>
			<div className="wee-lib-card__footer">
				<button type="button" className="wee-lib-insert" disabled={ busy } aria-label={ sprintf( /* translators: %s: template name */ __( 'Insert %s', 'wee-builder' ), template.title ) } onClick={ () => onInsert( template ) }>
					{ __( 'Insert', 'wee-builder' ) }
				</button>
				<span className="wee-lib-card__name">{ template.title }</span>
				<button
					type="button"
					className={ 'wee-lib-fav' + ( favorite ? ' is-on' : '' ) }
					aria-pressed={ favorite ? 'true' : 'false' }
					aria-label={ sprintf( /* translators: %s: template name */ __( 'Favorite %s', 'wee-builder' ), template.title ) }
					onClick={ () => onFavorite( template ) }
				>
					{ uiIcon( 'heart' ) }
				</button>
			</div>
		</li>
	);
}

export function LibraryModal( { onClose } ) {
	const library = useTemplates();
	const actions = useTemplateActions( library || { store: {} } );
	const [ tab, setTab ] = useState( 'blocks' );
	const [ category, setCategory ] = useState( '' );
	const [ favoritesOnly, setFavoritesOnly ] = useState( false );
	const [ query, setQuery ] = useState( '' );
	const [ preview, setPreview ] = useState( null );
	const [ saving, setSaving ] = useState( false );
	const [ favorites, setFavorites ] = useState( () => readFavorites() );
	const fileInput = useRef( null );

	useEffect( () => {
		if ( library ) {
			library.store.load();
		}
	}, [ library && library.store ] ); // eslint-disable-line react-hooks/exhaustive-deps

	if ( ! library ) {
		return null;
	}
	const { state } = library;
	const ready = state.status === 'ready';
	const starters = state.starters || [];
	const items = tab === 'blocks' ? starters.filter( ( t ) => t.kind !== 'page' ) : tab === 'pages' ? starters.filter( ( t ) => t.kind === 'page' ) : state.templates || [];
	const categories = Array.from( new Set( items.map( ( t ) => t.category ).filter( Boolean ) ) );
	const shown = filterItems( items, { category: tab === 'templates' ? '' : category, favoritesOnly: tab !== 'templates' && favoritesOnly, favorites, query } );
	const insertAndClose = ( template ) => actions.insert( template, onClose );
	const favorite = ( template ) => {
		const next = toggled( favorites, template.id );
		setFavorites( next );
		writeFavorites( next );
	};
	const changeTab = ( key ) => {
		setTab( key );
		setCategory( '' );
		setQuery( '' );
		setFavoritesOnly( false );
	};

	const chooseFile = () => fileInput.current && fileInput.current.click();
	const onFile = ( e ) => {
		const file = e.target.files && e.target.files[ 0 ];
		e.target.value = '';
		if ( file ) {
			actions.importFile( file, () => changeTab( 'templates' ) );
		}
	};

	const bar = preview ? (
		<div className="wee-lib-bar">
			<button type="button" className="wee-lib-back" onClick={ () => setPreview( null ) }>
				{ __( 'Back to Library', 'wee-builder' ) }
			</button>
			<span className="wee-lib-bar__spacer" />
			<button type="button" className="wee-lib-insert wee-lib-insert--solid" disabled={ actions.busy } onClick={ () => insertAndClose( preview ) }>
				{ __( 'Insert', 'wee-builder' ) }
			</button>
			<button type="button" className="wee-lib-icon" aria-label={ __( 'Close', 'wee-builder' ) } title={ __( 'Close', 'wee-builder' ) } onClick={ onClose }>
				{ uiIcon( 'close' ) }
			</button>
		</div>
	) : (
		<div className="wee-lib-bar">
			<div className="wee-lib-tabs" role="tablist" aria-label={ __( 'Library', 'wee-builder' ) }>
				{ LIBRARY_TABS.map( ( key ) => (
					<button key={ key } type="button" role="tab" aria-selected={ tab === key ? 'true' : 'false' } className={ 'wee-lib-tab' + ( tab === key ? ' is-active' : '' ) } onClick={ () => changeTab( key ) }>
						{ tabLabel( key ) }
					</button>
				) ) }
			</div>
			<div className="wee-lib-actions">
				<button type="button" className="wee-lib-icon" aria-label={ __( 'Sync library', 'wee-builder' ) } title={ __( 'Sync library', 'wee-builder' ) } onClick={ () => library.store.load( true ) }>
					{ uiIcon( 'refresh' ) }
				</button>
				<button type="button" className="wee-lib-icon" disabled={ ! ready || actions.busy } aria-label={ __( 'Import template', 'wee-builder' ) } title={ __( 'Import template', 'wee-builder' ) } onClick={ chooseFile }>
					{ uiIcon( 'upload' ) }
				</button>
				<input ref={ fileInput } type="file" accept=".json,application/json" className="wee-lib-file" tabIndex={ -1 } aria-hidden="true" onChange={ onFile } />
				<button type="button" className="wee-lib-icon" aria-label={ __( 'Save page as template', 'wee-builder' ) } title={ __( 'Save page as template', 'wee-builder' ) } onClick={ () => setSaving( true ) }>
					{ uiIcon( 'save' ) }
				</button>
				<button type="button" className="wee-lib-icon" aria-label={ __( 'Close', 'wee-builder' ) } title={ __( 'Close', 'wee-builder' ) } onClick={ onClose }>
					{ uiIcon( 'close' ) }
				</button>
			</div>
		</div>
	);

	return (
		<>
			<Modal title={ __( 'Library', 'wee-builder' ) } onClose={ onClose } className="wee-modal--library" bar={ bar }>
				{ preview ? (
					<div className="wee-lib-preview">
						<TemplateThumb template={ preview } library={ library } large />
					</div>
				) : (
					<>
						<div className="wee-lib-toolbar">
							{ tab !== 'templates' ? (
								<>
									<Dropdown
										className="wee-lib-category"
										ariaLabel={ __( 'Category', 'wee-builder' ) }
										value={ category }
										blank={ __( 'Category', 'wee-builder' ) }
										onChange={ setCategory }
										options={ [ { value: '', label: __( 'Category', 'wee-builder' ) }, ...categories.map( ( c ) => ( { value: c, label: c } ) ) ] }
									/>
									<SlideToggle label={ __( 'My Favorites', 'wee-builder' ) } checked={ favoritesOnly } onChange={ setFavoritesOnly } className="wee-lib-favtoggle" />
								</>
							) : null }
							<input type="search" className="wee-input wee-lib-search" placeholder={ __( 'Search', 'wee-builder' ) } aria-label={ __( 'Search templates', 'wee-builder' ) } value={ query } onChange={ ( e ) => setQuery( e.target.value ) } />
						</div>
						<div className="wee-lib-content">
							{ state.status === 'loading' || state.status === 'idle' ? <p className="wee-lib-empty" role="status">{ __( 'Loading templates…', 'wee-builder' ) }</p> : null }
							{ state.status === 'error' ? (
								<div className="wee-lib-empty" role="alert">
									<p>{ __( 'The templates could not be loaded.', 'wee-builder' ) }</p>
									<button type="button" className="wee-button" onClick={ () => library.store.load( true ) }>
										{ __( 'Try again', 'wee-builder' ) }
									</button>
								</div>
							) : null }
							{ ready && tab === 'templates' ? (
								items.length ? (
									<ul className="wee-lib-rows" aria-label={ __( 'Saved templates', 'wee-builder' ) }>
										{ shown.map( ( t ) => (
											<li key={ t.id } className="wee-lib-row" data-template={ String( t.id ) }>
												<span className="wee-lib-row__title">{ t.title }</span>
												<span className="wee-lib-row__type">{ kindLabel( t.kind ) }</span>
												<span className="wee-lib-row__date">{ t.date ? new Date( t.date ).toLocaleDateString() : '' }</span>
												<button type="button" className="wee-lib-insert wee-lib-insert--solid" disabled={ actions.busy } aria-label={ sprintf( /* translators: %s: template name */ __( 'Insert %s', 'wee-builder' ), t.title ) } onClick={ () => insertAndClose( t ) }>
													{ __( 'Insert', 'wee-builder' ) }
												</button>
												<button type="button" className="wee-lib-icon" disabled={ actions.busy } aria-label={ sprintf( /* translators: %s: template name */ __( 'Export %s', 'wee-builder' ), t.title ) } title={ __( 'Export', 'wee-builder' ) } onClick={ () => actions.exportFile( t ) }>
													{ uiIcon( 'download' ) }
												</button>
												{ t.canDelete ? (
													<button type="button" className="wee-lib-icon" aria-label={ sprintf( /* translators: %s: template name */ __( 'Delete %s', 'wee-builder' ), t.title ) } title={ __( 'Delete', 'wee-builder' ) } onClick={ () => actions.askDelete( t ) }>
														{ uiIcon( 'trash' ) }
													</button>
												) : null }
											</li>
										) ) }
									</ul>
								) : (
									<div className="wee-lib-empty">
										<h3>{ __( 'Haven’t Saved Templates Yet?', 'wee-builder' ) }</h3>
										<p>{ __( 'This is where your templates should be. Design it. Save it. Reuse it.', 'wee-builder' ) }</p>
										<button type="button" className="wee-button" disabled={ actions.busy } onClick={ chooseFile }>
											{ __( 'Import template', 'wee-builder' ) }
										</button>
									</div>
								)
							) : null }
							{ ready && tab !== 'templates' ? (
								shown.length ? (
									<ul className="wee-lib-grid" aria-label={ tabLabel( tab ) }>
										{ shown.map( ( t ) => (
											<Card key={ t.id } template={ t } library={ library } favorite={ favorites.includes( String( t.id ) ) } onFavorite={ favorite } onPreview={ setPreview } onInsert={ insertAndClose } busy={ actions.busy } />
										) ) }
									</ul>
								) : (
									<p className="wee-lib-empty">{ __( 'No templates found.', 'wee-builder' ) }</p>
								)
							) : null }
						</div>
					</>
				) }
			</Modal>
			{ saving ? <SaveTemplateDialog page onClose={ () => setSaving( false ) } /> : null }
			{ actions.confirm ? (
				<ConfirmDialog
					title={ __( 'Delete template?', 'wee-builder' ) }
					message={ sprintf(
						/* translators: %s: template name */
						__( '"%s" will be removed from the library for everyone. Pages that already use it keep their copy.', 'wee-builder' ),
						actions.confirm.title
					) }
					confirmLabel={ __( 'Delete', 'wee-builder' ) }
					busy={ actions.busy }
					onConfirm={ actions.remove }
					onCancel={ actions.cancelDelete }
				/>
			) : null }
		</>
	);
}

export default LibraryModal;
