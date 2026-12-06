/**
 * P3 support additions: lock config and api.refreshLock.
 */
import { normalizeConfig, normalizeLock } from './config';
import { createApi } from './api';

describe( 'lock config', () => {
	it( 'defaults to unlocked with a 60 s refresh', () => {
		expect( normalizeConfig( {} ).lock ).toEqual( { locked: false, name: '', takeOverUrl: '', interval: 60 } );
	} );

	it( 'reads the PHP lock state and rejects odd values', () => {
		expect( normalizeLock( { locked: true, name: 'Alice', takeOverUrl: 'u', interval: 30 } ) ).toEqual( { locked: true, name: 'Alice', takeOverUrl: 'u', interval: 30 } );
		expect( normalizeLock( { locked: 'yes', name: 5, interval: 1 } ) ).toEqual( { locked: false, name: '', takeOverUrl: '', interval: 60 } );
	} );
} );

describe( 'api.refreshLock', () => {
	it( 'posts to /lock/<id>', async () => {
		const calls = [];
		const api = createApi( ( o ) => {
			calls.push( o );
			return Promise.resolve( { locked: false } );
		} );
		await expect( api.refreshLock( 7 ) ).resolves.toEqual( { locked: false } );
		expect( calls ).toEqual( [ { path: '/wee-builder/v1/lock/7', method: 'POST' } ] );
	} );

	it( 'rejects bad ids without a request', async () => {
		const fetcher = jest.fn();
		await expect( createApi( fetcher ).refreshLock( 0 ) ).rejects.toThrow( RangeError );
		expect( fetcher ).not.toHaveBeenCalled();
	} );
} );
