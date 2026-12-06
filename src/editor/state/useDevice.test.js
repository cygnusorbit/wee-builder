/**
 * Tests for the editor device hook helpers.
 */
jest.mock(
	'@wordpress/data',
	() => ( { useSelect: ( mapSelect ) => mapSelect( ( name ) => global.__stores[ name ] ) } ),
	{ virtual: true }
);

import { deviceFromPreviewType, readPreviewType, useDevice } from './useDevice';

describe( 'deviceFromPreviewType', () => {
	test.each( [
		[ 'Desktop', 'desktop' ],
		[ 'Tablet', 'tablet' ],
		[ 'Mobile', 'mobile' ],
		[ 'tablet', 'tablet' ],
		[ 'MOBILE', 'mobile' ],
		[ 'Phone', 'desktop' ],
		[ '', 'desktop' ],
		[ undefined, 'desktop' ],
		[ null, 'desktop' ],
		[ 5, 'desktop' ],
		[ {}, 'desktop' ],
	] )( '%p -> %s', ( input, expected ) => {
		expect( deviceFromPreviewType( input ) ).toBe( expected );
	} );
} );

describe( 'readPreviewType', () => {
	it( 'prefers core/editor getDeviceType', () => {
		const select = ( name ) =>
			name === 'core/editor'
				? { getDeviceType: () => 'Tablet' }
				: { __experimentalGetPreviewDeviceType: () => 'Mobile' };
		expect( readPreviewType( select ) ).toBe( 'Tablet' );
	} );

	it( 'falls back to core/edit-post', () => {
		const select = ( name ) =>
			name === 'core/edit-post'
				? { __experimentalGetPreviewDeviceType: () => 'Mobile' }
				: undefined;
		expect( readPreviewType( select ) ).toBe( 'Mobile' );
	} );

	it( 'does not throw when stores are missing', () => {
		expect( readPreviewType( () => undefined ) ).toBeUndefined();
		expect( () =>
			readPreviewType( () => {
				throw new Error( 'no store' );
			} )
		).not.toThrow();
	} );
} );

describe( 'useDevice', () => {
	afterEach( () => {
		delete global.__stores;
	} );

	it( 'returns the mapped device', () => {
		global.__stores = { 'core/editor': { getDeviceType: () => 'Mobile' } };
		expect( useDevice() ).toBe( 'mobile' );
	} );

	it( 'defaults to desktop', () => {
		global.__stores = {};
		expect( useDevice() ).toBe( 'desktop' );
	} );
} );
