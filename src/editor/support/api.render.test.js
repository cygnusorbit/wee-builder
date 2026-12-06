import { createApi } from './api';

describe( 'api.renderDocument', () => {
	it( 'posts the tree to /render with the post id', async () => {
		const calls = [];
		const api = createApi( ( options ) => {
			calls.push( options );
			return Promise.resolve( { html: '<div></div>', css: '' } );
		} );
		const tree = { version: 1, root: [] };
		await expect( api.renderDocument( '9', tree ) ).resolves.toEqual( { html: '<div></div>', css: '' } );
		expect( calls ).toEqual( [ { path: '/wee-builder/v1/render', method: 'POST', data: { post_id: 9, tree } } ] );
	} );

	it( 'rejects bad post ids without calling the network', async () => {
		const fetcher = jest.fn();
		await expect( createApi( fetcher ).renderDocument( 0, {} ) ).rejects.toThrow( RangeError );
		expect( fetcher ).not.toHaveBeenCalled();
	} );
} );
