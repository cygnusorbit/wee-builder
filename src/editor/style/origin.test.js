import { parseOrigin, originString, parsePerspective, perspectiveString } from './origin';

describe( 'origin helpers', () => {
	it( 'parses origin with keywords and px depth', () => {
		expect( parseOrigin( '50% 50% 0px' ) ).toEqual( { x: 50, y: 50, z: 0 } );
		expect( parseOrigin( 'left top' ) ).toEqual( { x: 0, y: 0, z: '' } );
		expect( parseOrigin( 'center' ) ).toEqual( { x: 50, y: 50, z: '' } );
		expect( parseOrigin( '' ) ).toEqual( { x: '', y: '', z: '' } );
	} );

	it( 'returns null for values it cannot edit', () => {
		expect( parseOrigin( 'calc(10px + 5%) 0' ) ).toBeNull();
		expect( parseOrigin( '10px 20px' ) ).toBeNull();
		expect( parseOrigin( '1% 2% 3px 4px' ) ).toBeNull();
	} );

	it( 'serialises with defaults for blanks', () => {
		expect( originString( { x: 20, y: '', z: '' } ) ).toBe( '20% 50% 0px' );
		expect( originString( { x: 10, y: 90 }, false ) ).toBe( '10% 90%' );
	} );

	it( 'perspective is a plain px length', () => {
		expect( parsePerspective( '800px' ) ).toBe( 800 );
		expect( parsePerspective( '' ) ).toBe( '' );
		expect( parsePerspective( 'none' ) ).toBeNull();
		expect( perspectiveString( 600 ) ).toBe( '600px' );
		expect( perspectiveString( '' ) ).toBe( '' );
	} );
} );
