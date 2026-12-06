import { createApi, documentPath, NAMESPACE } from './api';

describe( 'api', () => {
	afterEach( () => {
		delete window.wp;
	} );

	it( 'builds document paths and rejects bad ids', () => {
		expect( NAMESPACE ).toBe( 'wee-builder/v1' );
		expect( documentPath( 12 ) ).toBe( '/wee-builder/v1/document/12' );
		expect( documentPath( '7' ) ).toBe( '/wee-builder/v1/document/7' );
		for ( const bad of [ 0, -1, 1.5, 'x', null, undefined, '1/../2' ] ) {
			expect( () => documentPath( bad ) ).toThrow( RangeError );
		}
	} );

	it( 'getDocument calls the injected fetcher with GET', async () => {
		const calls = [];
		const api = createApi( ( options ) => {
			calls.push( options );
			return Promise.resolve( { tree: { version: 1, root: [] } } );
		} );
		await expect( api.getDocument( 5 ) ).resolves.toEqual( { tree: { version: 1, root: [] } } );
		expect( calls ).toEqual( [ { path: '/wee-builder/v1/document/5', method: 'GET' } ] );
	} );

	it( 'saveDocument posts the tree', async () => {
		const calls = [];
		const tree = { version: 1, root: [ { id: 'n_00000001', type: 'container' } ] };
		const api = createApi( ( options ) => {
			calls.push( options );
			return Promise.resolve( { saved: true } );
		} );
		await api.saveDocument( 9, tree );
		expect( calls ).toEqual( [ { path: '/wee-builder/v1/document/9', method: 'POST', data: { tree } } ] );
	} );

	it( 'rejects (never throws synchronously) on bad ids or a missing global', async () => {
		const api = createApi( () => Promise.resolve( {} ) );
		await expect( api.getDocument( 0 ) ).rejects.toThrow( RangeError );
		await expect( createApi().getDocument( 1 ) ).rejects.toThrow( 'wp.apiFetch is not available' );
	} );

	it( 'falls back to the wp.apiFetch global at call time', async () => {
		const api = createApi();
		window.wp = { apiFetch: jest.fn( () => Promise.resolve( 'ok' ) ) };
		await expect( api.getDocument( 3 ) ).resolves.toBe( 'ok' );
		expect( window.wp.apiFetch ).toHaveBeenCalledWith( { path: '/wee-builder/v1/document/3', method: 'GET' } );
	} );

	it( 'passes fetcher errors through', async () => {
		const api = createApi( () => Promise.reject( new Error( 'rest_forbidden' ) ) );
		await expect( api.saveDocument( 1, {} ) ).rejects.toThrow( 'rest_forbidden' );
	} );
} );
