import {
	normaliseLength,
	parseBox,
	isUniformBox,
	cleanBox,
	sanitizeCssId,
	lengthOnChange,
	stripUnsafeChars,
} from './units';

describe( 'normaliseLength', () => {
	test.each( [
		[ '16', '16px' ],
		[ ' 1.5 ', '1.5px' ],
		[ '-2', '-2px' ],
		[ '0', '0' ],
		[ '0.0', '0' ],
		[ '2em', '2em' ],
		[ '50%', '50%' ],
		[ 'auto', 'auto' ],
		[ '', '' ],
		[ null, '' ],
		[ {}, '' ],
	] )( '%p -> %p', ( input, expected ) => {
		expect( normaliseLength( input ) ).toBe( expected );
	} );
} );

describe( 'parseBox', () => {
	it( 'reads objects, skipping empty and non-string sides', () => {
		expect( parseBox( { top: '1px', right: '', bottom: null, left: 4 } ) ).toEqual( {
			top: '1px',
			left: '4',
		} );
	} );

	it( 'expands shorthand strings', () => {
		expect( parseBox( '1px' ) ).toEqual( { top: '1px', right: '1px', bottom: '1px', left: '1px' } );
		expect( parseBox( '1px 2px' ) ).toEqual( { top: '1px', right: '2px', bottom: '1px', left: '2px' } );
		expect( parseBox( '1px 2px 3px' ) ).toEqual( { top: '1px', right: '2px', bottom: '3px', left: '2px' } );
		expect( parseBox( '1px 2px 3px 4px' ) ).toEqual( { top: '1px', right: '2px', bottom: '3px', left: '4px' } );
	} );

	it( 'ignores calls, long lists and non-boxes', () => {
		expect( parseBox( 'calc(1px + 2px)' ) ).toEqual( {} );
		expect( parseBox( '1 2 3 4 5' ) ).toEqual( {} );
		expect( parseBox( [ 1 ] ) ).toEqual( {} );
		expect( parseBox( undefined ) ).toEqual( {} );
	} );
} );

describe( 'box helpers', () => {
	it( 'isUniformBox', () => {
		expect( isUniformBox( {} ) ).toBe( true );
		expect( isUniformBox( parseBox( '4px' ) ) ).toBe( true );
		expect( isUniformBox( { top: '1px' } ) ).toBe( false );
		expect( isUniformBox( parseBox( '1px 2px' ) ) ).toBe( false );
	} );

	it( 'cleanBox drops empty sides and returns null when nothing is left', () => {
		expect( cleanBox( { top: ' 1px ', right: '', bottom: '', left: '' } ) ).toEqual( { top: '1px' } );
		expect( cleanBox( { top: '', right: '' } ) ).toBeNull();
	} );
} );

describe( 'sanitizeCssId', () => {
	it( 'keeps only A-Z a-z 0-9 _ -', () => {
		expect( sanitizeCssId( 'my id!' ) ).toBe( 'myid' );
		expect( sanitizeCssId( 'a-b_C9<x>' ) ).toBe( 'a-b_C9x' );
		expect( sanitizeCssId( 5 ) ).toBe( '' );
	} );
} );

describe( 'lengthOnChange', () => {
	test.each( [
		[ '16', '16px' ],
		[ '1.', '1px' ],
		[ '1.5', '1.5px' ],
		[ '.5', '.5px' ],
		[ '-2', '-2px' ],
		[ ' 8 ', '8px' ],
		[ '0', '0' ],
		[ '0.', '0' ],
		[ '-0', '0' ],
		[ '16px', '16px' ],
		[ '16p', '16p' ],
		[ '-', '-' ],
		[ 'auto', 'auto' ],
		[ '', '' ],
		[ 'calc(1px + 2px)', 'calc(1px + 2px)' ],
		[ null, '' ],
	] )( '%p -> %p', ( input, expected ) => {
		expect( lengthOnChange( input ) ).toBe( expected );
	} );

	it( 'normaliseLength also drops a trailing dot', () => {
		expect( normaliseLength( '3.' ) ).toBe( '3px' );
	} );
} );

describe( 'stripUnsafeChars', () => {
	it( 'removes compiler-forbidden characters', () => {
		expect( stripUnsafeChars( 'a;b{c}d<e>f[g]h"i\'j\\k' ) ).toBe( 'abcdefghijk' );
		expect( stripUnsafeChars( 'a/*b\nc\u0000d' ) ).toBe( 'abcd' );
		expect( stripUnsafeChars( '#ff0000' ) ).toBe( '#ff0000' );
		expect( stripUnsafeChars( 5 ) ).toBe( '' );
	} );
} );
