import { parseSides, joinSides, isUniform } from './sides';

describe( 'parseSides', () => {
	it( 'expands CSS shorthand like the browser does', () => {
		expect( parseSides( '4px' ) ).toEqual( { t: '4px', r: '4px', b: '4px', l: '4px' } );
		expect( parseSides( '1px 2px' ) ).toEqual( { t: '1px', r: '2px', b: '1px', l: '2px' } );
		expect( parseSides( '1px 2px 3px' ) ).toEqual( { t: '1px', r: '2px', b: '3px', l: '2px' } );
		expect( parseSides( ' 1px  2px 3px 4px ' ) ).toEqual( { t: '1px', r: '2px', b: '3px', l: '4px' } );
		expect( parseSides( '0' ).t ).toBe( '0' );
	} );
	it( 'is empty for no value and null for what it cannot split', () => {
		expect( parseSides( '' ) ).toEqual( { t: '', r: '', b: '', l: '' } );
		expect( parseSides( undefined ) ).toEqual( { t: '', r: '', b: '', l: '' } );
		[ 'var(--r)', 'calc(1px + 2px)', '1px 2px 3px 4px 5px', 'thin', '50% / 10%' ].forEach( ( v ) => expect( parseSides( v ) ).toBeNull() );
	} );
} );

describe( 'joinSides', () => {
	it( 'writes the shortest shorthand and fills unset sides with 0', () => {
		expect( joinSides( { t: '4px', r: '4px', b: '4px', l: '4px' } ) ).toBe( '4px' );
		expect( joinSides( { t: '1px', r: '2px', b: '1px', l: '2px' } ) ).toBe( '1px 2px' );
		expect( joinSides( { t: '1px', r: '2px', b: '3px', l: '2px' } ) ).toBe( '1px 2px 3px' );
		expect( joinSides( { t: '1px', r: '2px', b: '3px', l: '4px' } ) ).toBe( '1px 2px 3px 4px' );
		expect( joinSides( { t: '5px', r: '', b: '', l: '' } ) ).toBe( '5px 0 0' );
		expect( joinSides( { t: '', r: '', b: '', l: '' } ) ).toBe( '' );
	} );
	it( 'round trips', () => {
		[ '4px', '1px 2px', '1px 2px 3px', '1px 2px 3px 4px', '5px 0 0' ].forEach( ( v ) => expect( joinSides( parseSides( v ) ) ).toBe( v ) );
		expect( isUniform( parseSides( '3px' ) ) ).toBe( true );
		expect( isUniform( parseSides( '3px 4px' ) ) ).toBe( false );
	} );
} );
