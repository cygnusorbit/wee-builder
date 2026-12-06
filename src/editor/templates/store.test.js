/**
 * Template library store: load once, fetch trees, save, remove, errors.
 */
import { createTemplatesStore } from './store';

const flush = () => new Promise( ( resolve ) => setTimeout( resolve, 0 ) );

const fakeApi = ( overrides = {} ) => ( {
	listTemplates: jest.fn( () =>
		Promise.resolve( {
			templates: [ { id: 7, title: 'Mine', canDelete: true, preview: [ 'heading' ] } ],
			starters: [ { id: 'starter-hero', title: 'Hero', tree: { version: 1, root: [] } } ],
		} )
	),
	getTemplate: jest.fn( ( id ) => Promise.resolve( { template: { id, title: 'Mine', tree: { version: 1, root: [ { type: 'container' } ] } } } ) ),
	saveTemplate: jest.fn( ( t ) => Promise.resolve( { template: { id: 9, title: t.title, tree: t.tree, preview: [] } } ) ),
	deleteTemplate: jest.fn( ( id ) => Promise.resolve( { deleted: true, id } ) ),
	...overrides,
} );

describe( 'templates store', () => {
	it( 'loads once (again with force) and shares a pending request', async () => {
		const api = fakeApi();
		const store = createTemplatesStore( { api } );
		const seen = [];
		store.subscribe( ( s ) => seen.push( s.status ) );
		expect( store.getState().status ).toBe( 'idle' );
		const a = store.load();
		const b = store.load();
		expect( a ).toBe( b );
		await a;
		expect( store.getState().status ).toBe( 'ready' );
		expect( store.getState().templates.map( ( t ) => t.id ) ).toEqual( [ 7 ] );
		expect( store.getState().starters ).toHaveLength( 1 );
		await store.load();
		expect( api.listTemplates ).toHaveBeenCalledTimes( 1 );
		await store.load( true );
		expect( api.listTemplates ).toHaveBeenCalledTimes( 2 );
		expect( seen ).toEqual( [ 'loading', 'ready', 'loading', 'ready' ] );
	} );

	it( 'reports a failed load', async () => {
		const store = createTemplatesStore( { api: fakeApi( { listTemplates: () => Promise.reject( new Error( 'offline' ) ) } ) } );
		await store.load();
		expect( store.getState() ).toMatchObject( { status: 'error', error: 'offline' } );
	} );

	it( 'fetchTree: starters as they are, saved templates from the server', async () => {
		const api = fakeApi();
		const store = createTemplatesStore( { api } );
		const starter = { id: 'starter-hero', tree: { version: 1, root: [] } };
		expect( await store.fetchTree( starter ) ).toBe( starter );
		expect( api.getTemplate ).not.toHaveBeenCalled();
		const full = await store.fetchTree( { id: 7 } );
		expect( api.getTemplate ).toHaveBeenCalledWith( 7 );
		expect( full.tree.root ).toHaveLength( 1 );
	} );

	it( 'save puts the new template first (without its tree); remove drops it', async () => {
		const api = fakeApi();
		const store = createTemplatesStore( { api } );
		await store.load();
		const saved = await store.save( { title: 'New', kind: 'section', tree: { version: 1, root: [] } } );
		expect( saved.id ).toBe( 9 );
		expect( store.getState().templates.map( ( t ) => t.id ) ).toEqual( [ 9, 7 ] );
		expect( store.getState().templates[ 0 ].tree ).toBeUndefined();
		await store.remove( 7 );
		expect( api.deleteTemplate ).toHaveBeenCalledWith( 7 );
		expect( store.getState().templates.map( ( t ) => t.id ) ).toEqual( [ 9 ] );
	} );

	it( 'save and remove reject on errors and keep the list', async () => {
		const store = createTemplatesStore( {
			api: fakeApi( { saveTemplate: () => Promise.reject( new Error( 'no' ) ), deleteTemplate: () => Promise.reject( new Error( 'no' ) ) } ),
		} );
		await store.load();
		await expect( store.save( { title: 'x', tree: {} } ) ).rejects.toThrow( 'no' );
		await expect( store.remove( 7 ) ).rejects.toThrow( 'no' );
		expect( store.getState().templates.map( ( t ) => t.id ) ).toEqual( [ 7 ] );
		await flush();
	} );
} );
