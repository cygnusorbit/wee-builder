/**
 * Template library UI: the Library modal (Blocks | Pages | Templates; bundled
 * starters from assets/starters/*.json plus saved templates), insert at the preset
 * placement with fresh ids, delete through the own confirm dialog, and
 * "Save as template" from the context menu (own name dialog).
 */
import fs from 'fs';
import path from 'path';
import { createElement } from '@wordpress/element';
import { Panel } from '../Panel';
import { ContextMenu } from '../ContextMenu';
import { LibraryModal } from './LibraryModal';
import { TopBar } from '../TopBar';
import { SaveTemplateDialog } from './SaveTemplateDialog';
import { TemplatesProvider } from '../../templates/context';
import { createTemplatesStore } from '../../templates/store';
import { collectIds } from '../../model/tree';
import { select, setInsertTarget } from '../../store/actions';
import { normalizeConfig } from '../../support/config';
import { rawConfig, sampleTree } from '../../test-utils/editor-config';
import { renderEditor, makeStore, click, change, key, byText, byLabel, act, pick } from '../../test-utils/editor-render';

const elements = require( '../../../../tests/fixtures/editor/elements.json' );
const STARTER_DIR = path.resolve( __dirname, '../../../../assets/starters' );
const SLUGS = [ 'hero', 'features', 'call-to-action', 'cards', 'footer', 'landing' ];
const CATEGORIES = { hero: 'hero', features: 'features', 'call-to-action': 'call to action', cards: 'cards', footer: 'footer', landing: 'landing page' };

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await act( async () => {} );
	}
};

/** Starter entries as GET /templates returns them (trees from the bundled files). */
function starters() {
	return SLUGS.map( ( slug ) => {
		const raw = JSON.parse( fs.readFileSync( path.join( STARTER_DIR, slug + '.json' ), 'utf8' ) );
		const types = [];
		const walk = ( nodes ) =>
			nodes.forEach( ( n ) => {
				if ( n.type !== 'container' && n.type !== 'column' && ! types.includes( n.type ) ) {
					types.push( n.type );
				}
				walk( n.children || [] );
			} );
		walk( raw.root );
		return { id: 'starter-' + slug, slug, title: raw.title, kind: raw.kind, category: CATEGORIES[ slug ], source: 'starter', canDelete: false, preview: types, tree: raw };
	} );
}

const SAVED = [
	{ id: 31, title: 'My hero', kind: 'section', source: 'saved', canDelete: true, preview: [ 'heading', 'button' ] },
	{ id: 32, title: 'Shared', kind: 'section', source: 'saved', canDelete: false, preview: [ 'text' ] },
];

function fakeApi( overrides = {} ) {
	return {
		getDocument: jest.fn( () => Promise.resolve( { tree: { version: 1, root: [] } } ) ),
		renderDocument: jest.fn( () => Promise.resolve( { html: '', css: '' } ) ),
		listTemplates: jest.fn( () => Promise.resolve( { templates: SAVED.slice(), starters: starters() } ) ),
		getTemplate: jest.fn( ( id ) =>
			Promise.resolve( {
				template: {
					...SAVED[ 0 ],
					id,
					tree: {
						version: 1,
						root: [ { id: 'n_00000c01', type: 'container', content: {}, children: [ { id: 'n_00000c02', type: 'column', content: { width: '1_1' }, children: [ { id: 'n_00000c03', type: 'heading', content: { text: 'Saved heading' } } ] } ] } ],
					},
				},
			} )
		),
		saveTemplate: jest.fn( ( t ) => Promise.resolve( { template: { id: 40, title: t.title, kind: t.kind, source: 'saved', canDelete: true, preview: [], tree: t.tree } } ) ),
		deleteTemplate: jest.fn( ( id ) => Promise.resolve( { deleted: true, id } ) ),
		...overrides,
	};
}

function setup( element, { tree = sampleTree(), api = fakeApi(), canUse } = {} ) {
	const config = normalizeConfig( { ...rawConfig(), elements, ...( canUse === undefined ? {} : { templates: { canUse } } ) } );
	const { store } = makeStore( { config, tree } );
	const library = createTemplatesStore( { api } );
	const r = renderEditor( createElement( TemplatesProvider, { store: library }, element ), { store, config, api } );
	return { ...r, library, api };
}

afterEach( () => ( document.body.innerHTML = '' ) );

describe( 'Elements tab and the Library button', () => {
	it( 'the Elements tab no longer has a Templates sub-tab', () => {
		const r = setup( createElement( Panel ) );
		expect( r.container.querySelectorAll( '.wee-elements-panel [role="tab"]' ) ).toHaveLength( 0 );
		expect( r.container.querySelector( '.wee-element-tile' ) ).not.toBeNull();
		r.unmount();
	} );

	it( 'the top bar has a Library button only with the templates capability', () => {
		const onLibrary = jest.fn();
		const r = setup( createElement( TopBar, { onSave: jest.fn(), onLibrary } ) );
		click( byLabel( r.container, 'Library' ) );
		expect( onLibrary ).toHaveBeenCalledTimes( 1 );
		r.unmount();
		const n = setup( createElement( TopBar, { onSave: jest.fn(), onLibrary } ), { canUse: false } );
		expect( byLabel( n.container, 'Library' ) ).toBeNull();
		n.unmount();
	} );
} );

describe( 'template library access (P5: edit_pages by default)', () => {
	it( 'without the capability the library is never loaded and Save as template is disabled', async () => {
		const r = setup( createElement( Panel ), { canUse: false } );
		expect( r.container.querySelector( '.wee-element-tile' ) ).not.toBeNull();
		await flush();
		expect( r.api.listTemplates ).not.toHaveBeenCalled();
		r.unmount();

		const onSaveTemplate = jest.fn();
		const m = setup( createElement( ContextMenu, { menu: { id: 'n_00000c03', x: 1, y: 1 }, onClose: jest.fn(), onSaveTemplate } ), { canUse: false } );
		expect( byText( m.container, '[role="menuitem"]', 'Save as template' ).disabled ).toBe( true );
		m.unmount();
	} );

	it( 'config: templates.canUse defaults to true and is false only when the server says so', () => {
		expect( normalizeConfig( rawConfig() ).templates ).toEqual( { canUse: true } );
		expect( normalizeConfig( { ...rawConfig(), templates: { canUse: false } } ).templates ).toEqual( { canUse: false } );
		expect( normalizeConfig( { ...rawConfig(), templates: 'x' } ).templates ).toEqual( { canUse: true } );
	} );
} );

describe( 'LibraryModal', () => {
	const open = async ( options ) => {
		const onClose = jest.fn();
		const r = setup( createElement( LibraryModal, { onClose } ), options );
		await flush();
		return { ...r, onClose };
	};
	const tabs = ( r ) => Array.from( r.container.querySelectorAll( '.wee-lib-tabs [role="tab"]' ) );
	const names = ( r ) => Array.from( r.container.querySelectorAll( '.wee-lib-card__name' ) ).map( ( n ) => n.textContent );

	it( 'has Blocks | Pages | Templates; Blocks lists the bundled sections as cards', async () => {
		const r = await open();
		expect( tabs( r ).map( ( t ) => t.textContent ) ).toEqual( [ 'Blocks', 'Pages', 'Templates' ] );
		expect( r.container.querySelector( '[role="dialog"]' ).getAttribute( 'aria-modal' ) ).toBe( 'true' );
		expect( names( r ) ).toEqual( [ 'Hero', 'Three features', 'Call to action band', 'Three image cards', 'Simple footer' ] );
		expect( r.container.querySelectorAll( '.wee-lib-card .wee-thumb' ) ).toHaveLength( 5 );
		expect( r.api.listTemplates ).toHaveBeenCalledTimes( 1 );
		r.unmount();
	} );

	it( 'Pages lists the page starters; Templates lists saved ones as rows', async () => {
		const r = await open();
		click( tabs( r )[ 1 ] );
		expect( names( r ) ).toEqual( [ 'Landing page' ] );
		click( tabs( r )[ 2 ] );
		const rows = Array.from( r.container.querySelectorAll( '.wee-lib-row' ) );
		expect( rows.map( ( li ) => li.querySelector( '.wee-lib-row__title' ).textContent ) ).toEqual( [ 'My hero', 'Shared' ] );
		expect( rows[ 0 ].querySelector( '.wee-lib-row__type' ).textContent ).toBe( 'Section' );
		expect( byLabel( r.container, 'Delete My hero' ) ).not.toBeNull();
		expect( byLabel( r.container, 'Delete Shared' ) ).toBeNull();
		r.unmount();
	} );

	it( 'filters by category, favourites and search', async () => {
		const r = await open();
		const search = r.container.querySelector( '.wee-lib-search' );
		change( search, 'foot' );
		expect( names( r ) ).toEqual( [ 'Simple footer' ] );
		change( search, 'hero' );
		expect( names( r ) ).toEqual( [ 'Hero' ] ); // matches the category too
		change( search, '' );

		click( byLabel( r.container, 'Favorite Three features' ) );
		expect( byLabel( r.container, 'Favorite Three features' ).getAttribute( 'aria-pressed' ) ).toBe( 'true' );
		expect( JSON.parse( window.localStorage.getItem( 'wee-builder-template-favorites' ) ) ).toEqual( [ 'starter-features' ] );
		click( r.container.querySelector( '.wee-lib-toolbar [role="switch"]' ) );
		expect( names( r ) ).toEqual( [ 'Three features' ] );
		click( r.container.querySelector( '.wee-lib-toolbar [role="switch"]' ) );
		expect( names( r ) ).toHaveLength( 5 );

		pick( r.container.querySelector( '.wee-lib-category' ), 'footer' );
		expect( names( r ) ).toEqual( [ 'Simple footer' ] );
		window.localStorage.clear();
		r.unmount();
	} );

	it( 'the preview button opens a preview with Back to Library and Insert', async () => {
		const r = await open( { tree: { version: 1, root: [] } } );
		click( byLabel( r.container, 'Preview Hero' ) );
		expect( r.container.querySelector( '.wee-lib-preview .wee-thumb--large' ) ).not.toBeNull();
		expect( byText( r.container, 'button', 'Back to Library' ) ).not.toBeNull();
		click( byText( r.container, 'button', 'Back to Library' ) );
		expect( r.container.querySelector( '.wee-lib-grid' ) ).not.toBeNull();
		click( byLabel( r.container, 'Preview Hero' ) );
		click( byText( r.container, '.wee-lib-bar button', 'Insert' ) );
		await flush();
		expect( r.store.getState().tree.root ).toHaveLength( 1 );
		expect( r.onClose ).toHaveBeenCalled();
		r.unmount();
	} );

	it( 'every bundled starter (sections and the page) inserts cleanly', async () => {
		const config = normalizeConfig( { ...rawConfig(), elements } );
		starters().forEach( ( s ) => s.preview.forEach( ( type ) => expect( config.elementMap[ type ] ).toBeDefined() ) );
		const r = await open( { tree: { version: 1, root: [] } } );
		let count = 0;
		for ( const slug of SLUGS ) {
			const st = starters().find( ( x ) => x.slug === slug );
			click( tabs( r )[ st.kind === 'page' ? 1 : 0 ] );
			click( byLabel( r.container, 'Insert ' + st.title ) );
			await flush();
			count += st.tree.root.length;
		}
		expect( r.store.getState().tree.root ).toHaveLength( count );
		expect( r.store.getState().toasts.filter( ( t ) => t.kind === 'error' ) ).toEqual( [] );
		r.unmount();
	} );

	it( 'inserts after the selected top-level container with fresh ids and closes the library', async () => {
		const r = await open();
		act( () => r.store.dispatch( select( 'n_00000c03' ) ) );
		const before = r.store.getState().tree.root.map( ( n ) => n.id );
		click( byLabel( r.container, 'Insert Hero' ) );
		await flush();
		const root = r.store.getState().tree.root;
		expect( root ).toHaveLength( before.length + 1 );
		expect( root[ 0 ].id ).toBe( before[ 0 ] );
		expect( root[ 1 ].children[ 0 ].children[ 0 ].content.text ).toBe( 'Build pages your visitors love' );
		expect( r.store.getState().selectedId ).toBe( root[ 1 ].id );
		expect( collectIds( r.store.getState().tree ).size ).toBeGreaterThan( 0 );
		expect( r.store.getState().history.past.length ).toBe( 1 );
		expect( r.onClose ).toHaveBeenCalledTimes( 1 );
		r.unmount();
	} );

	it( 'reads a saved template from the server before inserting it; ids are replaced', async () => {
		const r = await open( { tree: { version: 1, root: [] } } );
		click( tabs( r )[ 2 ] );
		click( byLabel( r.container, 'Insert My hero' ) );
		await flush();
		expect( r.api.getTemplate ).toHaveBeenCalledWith( 31 );
		const root = r.store.getState().tree.root;
		expect( root[ 0 ].children[ 0 ].children[ 0 ].content.text ).toBe( 'Saved heading' );
		expect( root[ 0 ].id ).not.toBe( 'n_00000c01' );
		expect( r.store.getState().toasts.map( ( t ) => t.message ) ).toContain( '"My hero" inserted.' );
		r.unmount();
	} );

	it( 'deletes only after confirming in its own dialog', async () => {
		const confirmSpy = jest.spyOn( window, 'confirm' ).mockImplementation( () => true );
		const r = await open();
		click( tabs( r )[ 2 ] );
		click( byLabel( r.container, 'Delete My hero' ) );
		const dialogs = r.container.querySelectorAll( '[role="dialog"]' );
		const dialog = dialogs[ dialogs.length - 1 ];
		expect( dialog.textContent ).toContain( '"My hero" will be removed' );
		key( dialog, 'keydown', 'Escape' );
		expect( r.container.querySelectorAll( '[role="dialog"]' ) ).toHaveLength( 1 );
		expect( r.api.deleteTemplate ).not.toHaveBeenCalled();
		click( byLabel( r.container, 'Delete My hero' ) );
		click( byText( r.container, '[role="dialog"] button', 'Delete' ) );
		await flush();
		expect( r.api.deleteTemplate ).toHaveBeenCalledWith( 31 );
		expect( byLabel( r.container, 'Insert My hero' ) ).toBeNull();
		expect( confirmSpy ).not.toHaveBeenCalled();
		confirmSpy.mockRestore();
		r.unmount();
	} );

	it( 'Templates shows the Elementor empty state when nothing is saved', async () => {
		const api = fakeApi( { listTemplates: jest.fn( () => Promise.resolve( { templates: [], starters: starters() } ) ) } );
		const r = await open( { api } );
		click( tabs( r )[ 2 ] );
		expect( r.container.textContent ).toContain( 'This is where your templates should be. Design it. Save it. Reuse it.' );
		r.unmount();
	} );

	it( 'Save in the header saves the whole page as a page template', async () => {
		const r = await open();
		click( byLabel( r.container, 'Save page as template' ) );
		const dialogs = r.container.querySelectorAll( '[role="dialog"]' );
		const dialog = dialogs[ dialogs.length - 1 ];
		change( dialog.querySelector( 'input' ), 'Whole page' );
		click( byText( dialog, 'button', 'Save template' ) );
		await flush();
		expect( r.api.saveTemplate ).toHaveBeenCalledTimes( 1 );
		const sent = r.api.saveTemplate.mock.calls[ 0 ][ 0 ];
		expect( sent.kind ).toBe( 'page' );
		expect( sent.title ).toBe( 'Whole page' );
		expect( sent.tree.root.length ).toBeGreaterThan( 0 );
		expect( JSON.stringify( sent.tree ) ).not.toContain( '"id"' );
		r.unmount();
	} );

	it( 'Sync reloads the library; an error shows a retry', async () => {
		let fail = true;
		const api = fakeApi( { listTemplates: jest.fn( () => ( fail ? Promise.reject( new Error( 'x' ) ) : Promise.resolve( { templates: [], starters: starters() } ) ) ) } );
		const r = await open( { api } );
		expect( byText( r.container, '[role="alert"] p', 'The templates could not be loaded.' ) ).not.toBeNull();
		fail = false;
		click( byText( r.container, 'button', 'Try again' ) );
		await flush();
		expect( names( r ) ).toHaveLength( 5 );
		click( byLabel( r.container, 'Sync library' ) );
		await flush();
		expect( api.listTemplates ).toHaveBeenCalledTimes( 3 );
		r.unmount();
	} );
} );

describe( 'Save as template', () => {
	it( 'the context menu item opens the dialog for the node', () => {
		const onSaveTemplate = jest.fn();
		const onClose = jest.fn();
		const r = setup( createElement( ContextMenu, { menu: { id: 'n_00000c03', x: 1, y: 1 }, onClose, onSaveTemplate } ) );
		const item = byText( r.container, '[role="menuitem"]', 'Save as template' );
		expect( item.disabled ).toBe( false );
		click( item );
		expect( onSaveTemplate ).toHaveBeenCalledWith( 'n_00000c03' );
		expect( onClose ).toHaveBeenCalled();
		r.unmount();
	} );

	it( 'saves the nearest container under the typed name (no window.prompt)', async () => {
		const promptSpy = jest.spyOn( window, 'prompt' ).mockImplementation( () => 'x' );
		const onClose = jest.fn();
		const r = setup( createElement( SaveTemplateDialog, { nodeId: 'n_00000c03', onClose } ) );
		const dialog = r.container.querySelector( '[role="dialog"]' );
		expect( dialog.querySelector( 'h2' ).textContent ).toBe( 'Save as template' );
		const input = byText( r.container, 'label', 'Template name' ) && r.container.querySelector( '#wee-template-name' );
		expect( document.activeElement ).toBe( input );
		const submit = byText( r.container, 'button', 'Save template' );
		expect( submit.disabled ).toBe( true );

		change( input, '  Hero band  ' );
		expect( submit.disabled ).toBe( false );
		// Keys typed in the dialog never reach the editor shortcuts.
		const bubbled = jest.fn();
		window.addEventListener( 'keydown', bubbled );
		key( input, 'keydown', 'Delete' );
		window.removeEventListener( 'keydown', bubbled );
		expect( bubbled ).not.toHaveBeenCalled();

		click( submit );
		await flush();
		expect( r.api.saveTemplate ).toHaveBeenCalledTimes( 1 );
		const sent = r.api.saveTemplate.mock.calls[ 0 ][ 0 ];
		expect( sent.title ).toBe( 'Hero band' );
		expect( sent.kind ).toBe( 'section' );
		expect( sent.tree.root ).toHaveLength( 1 );
		expect( sent.tree.root[ 0 ].type ).toBe( 'container' );
		expect( JSON.stringify( sent.tree ) ).not.toContain( '"id"' );
		expect( sent.tree.root[ 0 ].children[ 0 ].children.map( ( n ) => n.type ) ).toEqual( [ 'heading', 'text' ] );
		expect( onClose ).toHaveBeenCalled();
		expect( r.store.getState().toasts.map( ( t ) => t.message ) ).toContain( 'Template "Hero band" saved.' );
		expect( r.library.getState().templates[ 0 ].title ).toBe( 'Hero band' );
		expect( promptSpy ).not.toHaveBeenCalled();
		promptSpy.mockRestore();
		r.unmount();
	} );

	it( 'keeps the dialog open with the error when saving fails', async () => {
		const api = fakeApi( { saveTemplate: () => Promise.reject( new Error( 'Give the template a name.' ) ) } );
		const onClose = jest.fn();
		const r = setup( createElement( SaveTemplateDialog, { nodeId: 'n_00000c01', onClose } ), { api } );
		change( r.container.querySelector( '#wee-template-name' ), 'X' );
		click( byText( r.container, 'button', 'Save template' ) );
		await flush();
		expect( byText( r.container, '[role="alert"]', 'Give the template a name.' ) ).not.toBeNull();
		expect( onClose ).not.toHaveBeenCalled();
		click( byText( r.container, 'button', 'Cancel' ) );
		expect( onClose ).toHaveBeenCalled();
		r.unmount();
	} );

	it( 'the template UI never uses window.prompt or window.confirm', () => {
		[ 'ui/templates/LibraryModal.js', 'ui/templates/useTemplateActions.js', 'ui/templates/SaveTemplateDialog.js', 'ui/Modal.js', 'ui/ContextMenu.js', 'templates/store.js' ].forEach( ( f ) => {
			const src = fs.readFileSync( path.resolve( __dirname, '../..', f ), 'utf8' );
			expect( src ).not.toMatch( /\b(?:window\.)?(?:prompt|confirm)\s*\(/ );
		} );
	} );
} );
