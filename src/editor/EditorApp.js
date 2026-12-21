/**
 * The editor app: full-screen grid of TopBar, Panel, Canvas and (optional)
 * Navigator. Wires loading, saving (button, Ctrl/Cmd+S, autosave),
 * keyboard shortcuts, the node clipboard (copy/cut/paste events), drags
 * from the panel (drag hub), the post lock banner and refresh, the
 * template library (P4b: store, "Save as template" dialog) and the
 * leave-page warning while there are unsaved changes.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useMemo, useState, useCallback, useRef } from '@wordpress/element';
import { StoreProvider, useSelect } from './store/context';
import { loadTree, toast } from './store/actions';
import { createSaver } from './store/saver';
import { startAutosave } from './store/autosave';
import { createShortcutHandler } from './store/shortcuts';
import { TopBar } from './ui/TopBar';
import { Panel } from './ui/Panel';
import { PanelResizer } from './ui/PanelResizer';
import { Canvas } from './ui/Canvas';
import { Navigator } from './ui/Navigator';
import { ContextMenu } from './ui/ContextMenu';
import { Toasts } from './ui/Toasts';
import { LockBanner } from './ui/LockBanner';
import { createClipboard } from './support/clipboard';
import { createDragHub, DragHubContext, useDragState } from './dnd/dragHub';
import { DragGhost } from './dnd/DragGhost';
import { createGlobalStylesStore } from './globalStyles/store';
import { GlobalStylesProvider } from './globalStyles/context';
import { createTemplatesStore } from './templates/store';
import { TemplatesProvider } from './templates/context';
import { SaveTemplateDialog } from './ui/templates/SaveTemplateDialog';
import { LibraryModal } from './ui/templates/LibraryModal';
import { LinkDialog } from './ui/LinkDialog';
import { QuickFinder } from './ui/QuickFinder';

function Layout( { onSave, onKey, win, clipboard, bridgeRef, lock } ) {
	const navigatorOpen = useSelect( ( s ) => s.navigatorOpen );
	const dragging = !! useDragState().drag;
	const [ menu, setMenu ] = useState( null );
	// Side panel hidden by the edge tab (patch 311).
	const [ panelCollapsed, setPanelCollapsed ] = useState( false );
	const togglePanel = useCallback( () => setPanelCollapsed( ( c ) => ! c ), [] );
	const closeMenu = useCallback( () => setMenu( null ), [] );
	// Node id whose container is being saved as a template (P4b).
	const [ saveFor, setSaveFor ] = useState( null );
	const closeSave = useCallback( () => setSaveFor( null ), [] );
	// The template Library modal (top bar button).
	const [ libraryOpen, setLibraryOpen ] = useState( false );
	const openLibrary = useCallback( () => setLibraryOpen( true ), [] );
	const closeLibrary = useCallback( () => setLibraryOpen( false ), [] );
	// Quick finder (top bar search, Ctrl/Cmd+K) and the whole page as a template.
	const [ finderOpen, setFinderOpen ] = useState( false );
	const openFinder = useCallback( () => setFinderOpen( true ), [] );
	const closeFinder = useCallback( () => setFinderOpen( false ), [] );
	const [ pageTemplate, setPageTemplate ] = useState( false );
	const openPageTemplate = useCallback( () => setPageTemplate( true ), [] );
	const closePageTemplate = useCallback( () => setPageTemplate( false ), [] );
	useEffect( () => {
		const w = win || window;
		const onFinderKey = ( event ) => {
			if ( ( event.metaKey || event.ctrlKey ) && ! event.altKey && ! event.shiftKey && String( event.key ).toLowerCase() === 'k' ) {
				event.preventDefault();
				setFinderOpen( true );
			}
		};
		w.addEventListener( 'keydown', onFinderKey );
		return () => w.removeEventListener( 'keydown', onFinderKey );
	}, [ win ] );
	// Rich text link being edited on the canvas (P5): { id, href, newTab, hasLink }.
	const [ linkFor, setLinkFor ] = useState( null );
	const answerLink = useCallback(
		( result ) => {
			setLinkFor( null );
			// Answer once the dialog is gone and has given the focus back, so the
			// canvas text gets the focus last and editing simply continues.
			( win || window ).setTimeout( () => {
				if ( bridgeRef && bridgeRef.current ) {
					bridgeRef.current.applyLink( result );
				}
			}, 0 );
		},
		[ bridgeRef, win ]
	);
	return (
		<div className={ 'wee-editor' + ( navigatorOpen ? ' has-navigator' : '' ) + ( panelCollapsed ? ' is-panel-collapsed' : '' ) + ( dragging ? ' is-dragging' : '' ) + ( lock && lock.locked ? ' is-locked' : '' ) }>
			<TopBar onSave={ onSave } onLibrary={ openLibrary } onSearch={ openFinder } onSaveTemplate={ openPageTemplate } />
			<Panel />
			<PanelResizer collapsed={ panelCollapsed } onToggle={ togglePanel } />
			<Canvas onCanvasKey={ onKey } onContextMenu={ setMenu } onLinkRequest={ setLinkFor } hostWindow={ win } clipboard={ clipboard } bridgeRef={ bridgeRef } />
			{ navigatorOpen ? <Navigator onContextMenu={ setMenu } /> : null }
			<ContextMenu menu={ menu } onClose={ closeMenu } clipboard={ clipboard } onSaveTemplate={ setSaveFor } />
			{ saveFor ? <SaveTemplateDialog nodeId={ saveFor } onClose={ closeSave } /> : null }
			{ libraryOpen ? <LibraryModal onClose={ closeLibrary } /> : null }
			{ finderOpen ? <QuickFinder onClose={ closeFinder } onLibrary={ openLibrary } onSaveTemplate={ openPageTemplate } win={ win } /> : null }
			{ pageTemplate ? <SaveTemplateDialog page onClose={ closePageTemplate } /> : null }
			{ linkFor ? <LinkDialog request={ linkFor } onAnswer={ answerLink } /> : null }
			<LockBanner lock={ lock } />
			<DragGhost />
			<Toasts />
		</div>
	);
}

/**
 * Toast text for a page converted from the old Gutenberg blocks.
 *
 * @param {{blocks: number, approximated: number}} converted Counts from the server.
 * @return {string} Message.
 */
export function convertedMessage( converted ) {
	const base = sprintf(
		/* translators: %d: number of old blocks */
		__( 'This page was built with the old blocks (%d converted). Check it, then save; the old content is kept.', 'wee-builder' ),
		Number( converted && converted.blocks ) || 0
	);
	return converted && converted.approximated > 0
		? base + ' ' + sprintf( /* translators: %d: number of blocks */ __( '%d blocks were simplified.', 'wee-builder' ), converted.approximated )
		: base;
}

/**
 * @param {Object} props
 * @param {Object} props.store  Store (createStore + createReducer).
 * @param {Object} props.config Normalized config.
 * @param {Object} props.api    Api (getDocument, saveDocument, renderDocument).
 * @param {Object} [props.win]  Window for listeners (default global).
 */
export function App( { store, config, api, win } ) {
	const host = win || window;
	const [ lock, setLock ] = useState( config.lock );
	const lockRef = useRef( lock );
	lockRef.current = lock;
	const save = useMemo(
		() =>
			createSaver( {
				store,
				api,
				postId: config.postId,
				isBlocked: () => !! ( lockRef.current && lockRef.current.locked ),
				onLocked: ( state ) => setLock( ( current ) => ( { ...current, ...( state && typeof state === 'object' ? state : {} ), locked: true } ) ),
			} ),
		[ store, api, config.postId ]
	);
	const clipboard = useMemo( () => createClipboard( { store, elementMap: config.elementMap } ), [ store, config.elementMap ] );
	const hub = useMemo( () => createDragHub(), [] );
	const bridgeRef = useRef( null );
	const gs = config.globalStyles || { data: {}, theme: { colors: [], fonts: [], sizes: [] }, canEdit: false };
	const gsStore = useMemo( () => createGlobalStylesStore( { initial: gs.data, api, hasPrevious: gs.hasPrevious, hasNext: gs.hasNext } ), [] ); // eslint-disable-line react-hooks/exhaustive-deps
	const templatesStore = useMemo( () => createTemplatesStore( { api } ), [ api ] );
	const onKey = useMemo(
		() =>
			createShortcutHandler( {
				store,
				save,
				clipboard,
				win: host,
				editText: ( id ) => !! ( bridgeRef.current && bridgeRef.current.editText( id ) ),
			} ),
		[ store, save, clipboard, host ]
	);

	// Copy, cut and paste of nodes in the editor document (the canvas has its own).
	useEffect( () => {
		const doc = host.document;
		if ( ! doc ) {
			return undefined;
		}
		const onClip = ( event ) => clipboard.handleEvent( event, host );
		[ 'copy', 'cut', 'paste' ].forEach( ( t ) => doc.addEventListener( t, onClip ) );
		return () => {
			[ 'copy', 'cut', 'paste' ].forEach( ( t ) => doc.removeEventListener( t, onClip ) );
			clipboard.destroy();
		};
	}, [ host, clipboard ] );

	// Keep the post lock (Admin\PostLock) and learn when someone else takes it.
	useEffect( () => {
		if ( ! config.postId || typeof api.refreshLock !== 'function' ) {
			return undefined;
		}
		const seconds = config.lock && config.lock.interval ? config.lock.interval : 60;
		const timer = host.setInterval( () => {
			api.refreshLock( config.postId ).then(
				( state ) => state && typeof state === 'object' && setLock( { ...config.lock, ...state } ),
				() => {}
			);
		}, seconds * 1000 );
		return () => host.clearInterval( timer );
	}, [ host, api, config.postId, config.lock ] );

	useEffect( () => {
		if ( ! config.postId ) {
			return;
		}
		api.getDocument( config.postId ).then(
			( response ) => {
				const converted = response && response.converted;
				store.dispatch( loadTree( response && response.tree, { dirty: !! converted } ) );
				if ( converted ) {
					store.dispatch( toast( convertedMessage( converted ), 'info' ) );
				}
			},
			() => store.dispatch( toast( __( 'The page could not be loaded.', 'wee-builder' ), 'error' ) )
		);
	}, [ store, api, config.postId ] );

	useEffect(
		() => ( config.postId ? startAutosave( { store, save, status: config.status, getStatus: () => store.getState().postStatus || config.status } ) : undefined ),
		[ store, save, config.postId, config.status ]
	);

	useEffect( () => {
		const onKeyDown = ( event ) => onKey( event );
		const onBeforeUnload = ( event ) => {
			if ( store.getState().dirty || gsStore.getState().dirty ) {
				event.preventDefault();
				event.returnValue = '';
				return '';
			}
			return undefined;
		};
		host.addEventListener( 'keydown', onKeyDown );
		host.addEventListener( 'beforeunload', onBeforeUnload );
		return () => {
			host.removeEventListener( 'keydown', onKeyDown );
			host.removeEventListener( 'beforeunload', onBeforeUnload );
		};
	}, [ host, onKey, store, gsStore ] );

	return (
		<StoreProvider store={ store } config={ config } api={ api }>
			<GlobalStylesProvider store={ gsStore } theme={ gs.theme } canEdit={ gs.canEdit } managed={ gs.managed } managedLabels={ gs.managedLabels }>
				<TemplatesProvider store={ templatesStore }>
					<DragHubContext.Provider value={ hub }>
						<Layout onSave={ ( options ) => save( options ) } onKey={ onKey } win={ host } clipboard={ clipboard } bridgeRef={ bridgeRef } lock={ lock } />
					</DragHubContext.Provider>
				</TemplatesProvider>
			</GlobalStylesProvider>
		</StoreProvider>
	);
}

export default App;
