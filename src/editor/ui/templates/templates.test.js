/**
 * P4b template library UI: Elements | Templates sub-tabs, the list (saved
 * + bundled starters from assets/starters/*.json), insert at the preset
 * placement with fresh ids, delete through the own confirm dialog, and
 * "Save as template" from the context menu (own name dialog).
 */
import fs from 'fs';
import path from 'path';
import { createElement } from '@wordpress/element';
import { Panel } from '../Panel';
import { ContextMenu } from '../ContextMenu';
import { TemplatesPanel } from './TemplatesPanel';
import { SaveTemplateDialog } from './SaveTemplateDialog';
import { TemplatesProvider } from '../../templates/context';
import { createTemplatesStore } from '../../templates/store';
import { collectIds } from '../../model/tree';
import { select, setInsertTarget } from '../../store/actions';
import { normalizeConfig } from '../../support/config';
import { rawConfig, sampleTree } from '../../test-utils/editor-config';
import { renderEditor, makeStore, click, change, key, byText, byLabel, act } from '../../test-utils/editor-render';

const elements = require( '../../../../tests/fixtures/editor/elements.json' );
const STARTER_DIR = path.resolve( __dirname, '../../../../assets/starters' );
const SLUGS = [ 'hero', 'features', 'call-to-action', 'cards', 'footer' ];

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
		return { id: 'starter-' + slug, slug, title: raw.title, kind: raw.kind, source: 'starter', canDelete: false, preview: types, tree: raw };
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

const openTemplates = ( r ) => click( byText( r.container, '.wee-elements-panel [role="tab"]', 'Templates' ) );

afterEach( () => ( document.body.innerHTML = '' ) );

describe( 'Elements | Templates sub-tabs', () => {
	it( 'switches between the element tiles and the library, and keeps the choice', async () => {
		const r = setup( createElement( Panel ) );
		const sub = Array.from( r.container.querySelectorAll( '.wee-elements-panel [role="tab"]' ) ).map( ( t ) => t.textContent );
		expect( sub ).toEqual( [ 'Elements', 'Templates' ] );
		expect( r.container.querySelector( '.wee-element-tile' ) ).not.toBeNull();

		openTemplates( r );
		await flush();
		expect( r.container.querySelector( '.wee-element-tile' ) ).toBeNull();
		expect( byText( r.container, 'h2', 'Starter' ) ).not.toBeNull();

		// Settings and back: still on Templates.
		click( byText( r.container, '.wee-panel > [role="tablist"] [role="tab"]', 'Settings' ) );
		click( byText( r.container, '.wee-panel > [role="tablist"] [role="tab"]', 'Elements' ) );
		expect( byText( r.container, 'h2', 'Starter' ) ).not.toBeNull();

		// A "+" insert target always shows the element tiles.
		act( () => r.store.dispatch( setInsertTarget( { parentId: 'n_00000c02', index: 0 } ) ) );
		expect( r.container.querySelector( '.wee-element-tile' ) ).not.toBeNull();
		r.unmount();
	} );
} );

describe( 'template library access (P5: edit_pages by default)', () => {
	it( 'without the capability there is no Templates sub-tab and Save as template is disabled', async () => {
		const r = setup( createElement( Panel ), { canUse: false } );
		const sub = Array.from( r.container.querySelectorAll( '.wee-elements-panel [role="tab"]' ) ).map( ( t ) => t.textContent );
		expect( sub ).toEqual( [ 'Elements' ] );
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

describe( 'TemplatesPanel', () => {
	it( 'lists saved templates and the read-only starters with structure previews', async () => {
		const r = setup( createElement( TemplatesPanel ) );
		expect( byText( r.container, '[role="status"]', 'Loading templates…' ) ).not.toBeNull();
		await flush();
		expect( r.api.listTemplates ).toHaveBeenCalledTimes( 1 );

		const saved = r.container.querySelectorAll( '[aria-label="Saved templates"] .wee-template' );
		expect( Array.from( saved ).map( ( li ) => li.querySelector( '.wee-template__title' ).textContent ) ).toEqual( [ 'My hero', 'Shared' ] );
		expect( saved[ 0 ].querySelectorAll( '.wee-template__type svg' ) ).toHaveLength( 2 );
		expect( byLabel( r.container, 'Delete My hero' ) ).not.toBeNull();
		expect( byLabel( r.container, 'Delete Shared' ) ).toBeNull();

		const list = r.container.querySelectorAll( '[aria-label="Starter templates"] .wee-template' );
		expect( list ).toHaveLength( SLUGS.length );
		expect( Array.from( list ).map( ( li ) => li.querySelector( '.wee-template__title' ).textContent ) ).toEqual( [ 'Hero', 'Three features', 'Call to action band', 'Three image cards', 'Simple footer' ] );
		Array.from( list ).forEach( ( li ) => {
			expect( li.querySelector( '.wee-template__delete' ) ).toBeNull();
			expect( li.querySelectorAll( '.wee-template__type svg' ).length ).toBeGreaterThan( 0 );
		} );
		r.unmount();
	} );

	it( 'every starter uses only elements the editor knows and inserts cleanly', async () => {
		const config = normalizeConfig( { ...rawConfig(), elements } );
		starters().forEach( ( s ) => s.preview.forEach( ( type ) => expect( config.elementMap[ type ] ).toBeDefined() ) );

		const r = setup( createElement( TemplatesPanel ), { tree: { version: 1, root: [] } } );
		await flush();
		for ( const slug of SLUGS ) {
			const title = starters().find( ( s ) => s.slug === slug ).title;
			click( byLabel( r.container, 'Insert ' + title ) );
			await flush();
		}
		const root = r.store.getState().tree.root;
		expect( root ).toHaveLength( SLUGS.length );
		expect( root.map( ( n ) => n.type ) ).toEqual( SLUGS.map( () => 'container' ) );
		expect( r.store.getState().toasts.filter( ( t ) => t.kind === 'error' ) ).toEqual( [] );
		r.unmount();
	} );

	it( 'inserts after the selected top-level container with fresh ids (twice = no duplicates)', async () => {
		const r = setup( createElement( TemplatesPanel ) );
		await flush();
		act( () => r.store.dispatch( select( 'n_00000c03' ) ) );
		const before = r.store.getState().tree.root.map( ( n ) => n.id );

		click( byLabel( r.container, 'Insert Hero' ) );
		await flush();
		let root = r.store.getState().tree.root;
		expect( root ).toHaveLength( before.length + 1 );
		expect( root[ 0 ].id ).toBe( before[ 0 ] );
		expect( root[ 1 ].children[ 0 ].children[ 0 ].content.text ).toBe( 'Build pages your visitors love' );
		expect( r.store.getState().selectedId ).toBe( root[ 1 ].id );

		// Selected is now the inserted container: the next copy goes right after it.
		click( byLabel( r.container, 'Insert Hero' ) );
		await flush();
		root = r.store.getState().tree.root;
		expect( root ).toHaveLength( before.length + 2 );
		const all = [];
		const walk = ( nodes ) => nodes.forEach( ( n ) => ( all.push( n.id ), walk( n.children || [] ) ) );
		walk( root );
		expect( new Set( all ).size ).toBe( all.length );
		expect( collectIds( r.store.getState().tree ).size ).toBe( all.length );

		// One undo step per insert.
		expect( r.store.getState().history.past.length ).toBe( 2 );
		r.unmount();
	} );

	it( 'reads a saved template from the server before inserting it; ids are replaced', async () => {
		const r = setup( createElement( TemplatesPanel ), { tree: { version: 1, root: [] } } );
		await flush();
		click( byLabel( r.container, 'Insert My hero' ) );
		await flush();
		expect( r.api.getTemplate ).toHaveBeenCalledWith( 31 );
		const root = r.store.getState().tree.root;
		expect( root ).toHaveLength( 1 );
		expect( root[ 0 ].children[ 0 ].children[ 0 ].content.text ).toBe( 'Saved heading' );
		expect( root[ 0 ].id ).not.toBe( 'n_00000c01' );
		expect( r.store.getState().toasts.map( ( t ) => t.message ) ).toContain( '"My hero" inserted.' );
		r.unmount();
	} );

	it( 'deletes only after confirming in its own dialog', async () => {
		const confirmSpy = jest.spyOn( window, 'confirm' ).mockImplementation( () => true );
		const r = setup( createElement( TemplatesPanel ) );
		await flush();

		click( byLabel( r.container, 'Delete My hero' ) );
		const dialog = r.container.querySelector( '[role="dialog"]' );
		expect( dialog.getAttribute( 'aria-modal' ) ).toBe( 'true' );
		expect( dialog.textContent ).toContain( '"My hero" will be removed' );
		expect( document.activeElement.textContent ).toBe( 'Cancel' );

		// Escape cancels.
		key( dialog, 'keydown', 'Escape' );
		expect( r.container.querySelector( '[role="dialog"]' ) ).toBeNull();
		expect( r.api.deleteTemplate ).not.toHaveBeenCalled();

		click( byLabel( r.container, 'Delete My hero' ) );
		click( byText( r.container, '[role="dialog"] button', 'Delete' ) );
		await flush();
		expect( r.api.deleteTemplate ).toHaveBeenCalledWith( 31 );
		expect( r.container.querySelector( '[role="dialog"]' ) ).toBeNull();
		expect( byLabel( r.container, 'Insert My hero' ) ).toBeNull();
		expect( confirmSpy ).not.toHaveBeenCalled();
		confirmSpy.mockRestore();
		r.unmount();
	} );

	it( 'shows an error with a retry', async () => {
		let fail = true;
		const api = fakeApi( { listTemplates: jest.fn( () => ( fail ? Promise.reject( new Error( 'x' ) ) : Promise.resolve( { templates: [], starters: [] } ) ) ) } );
		const r = setup( createElement( TemplatesPanel ), { api } );
		await flush();
		expect( byText( r.container, '[role="alert"] p', 'The templates could not be loaded.' ) ).not.toBeNull();
		fail = false;
		click( byText( r.container, 'button', 'Try again' ) );
		await flush();
		expect( byText( r.container, 'p', 'No saved templates yet. Right-click a container and choose "Save as template".' ) ).not.toBeNull();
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
		[ 'ui/templates/TemplatesPanel.js', 'ui/templates/SaveTemplateDialog.js', 'ui/Modal.js', 'ui/ContextMenu.js', 'templates/store.js' ].forEach( ( f ) => {
			const src = fs.readFileSync( path.resolve( __dirname, '../..', f ), 'utf8' );
			expect( src ).not.toMatch( /\b(?:window\.)?(?:prompt|confirm)\s*\(/ );
		} );
	} );
} );
