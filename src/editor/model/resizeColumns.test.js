import { resizeColumns, parseFraction, fractionLabel, widthField, effectiveWidth } from './resizeColumns';

describe( 'resizeColumns', () => {
	it( 'snaps and keeps the pair sum (1/2 + 1/2 -> 2/3 + 1/3)', () => {
		expect( resizeColumns( [ '1_2', '1_2' ], 0, 0.15 ) ).toEqual( [ '2_3', '1_3' ] );
		expect( resizeColumns( [ '1_2', '1_2' ], 0, 0.26 ) ).toEqual( [ '3_4', '1_4' ] );
		expect( resizeColumns( [ '1_2', '1_2' ], 0, -0.18 ) ).toEqual( [ '1_3', '2_3' ] );
	} );

	it( 'a tiny drag keeps the widths', () => {
		expect( resizeColumns( [ '1_2', '1_2' ], 0, 0.01 ) ).toEqual( [ '1_2', '1_2' ] );
	} );

	it( 'never goes below the smallest pair that still adds up', () => {
		expect( resizeColumns( [ '1_2', '1_2' ], 0, -0.9 ) ).toEqual( [ '1_6', '5_6' ] );
		expect( resizeColumns( [ '1_2', '1_2' ], 0, 0.9 ) ).toEqual( [ '5_6', '1_6' ] );
	} );

	it( 'works on the middle edge of three columns and keeps the row sum exactly 1', () => {
		const out = resizeColumns( [ '1_3', '1_3', '1_3' ], 1, 0.17 );
		expect( out ).toEqual( [ '1_3', '1_2', '1_6' ] );
		const total = out.map( parseFraction ).reduce( ( a, f ) => [ a[ 0 ] * f[ 1 ] + f[ 0 ] * a[ 1 ], a[ 1 ] * f[ 1 ] ], [ 0, 1 ] );
		expect( total[ 0 ] ).toBe( total[ 1 ] );
	} );

	it( 'a pair summing to 2/3 only gets pairs that sum to 2/3', () => {
		expect( resizeColumns( [ '1_3', '1_3', '1_3' ], 0, 0.2 ) ).toEqual( [ '1_2', '1_6', '1_3' ] );
	} );

	it( 'the last column (no neighbour) snaps alone', () => {
		expect( resizeColumns( [ '1_2', '1_2' ], 1, -0.15 ) ).toEqual( [ '1_2', '1_3' ] );
		expect( resizeColumns( [ '1_1' ], 0, -0.3 ) ).toEqual( [ '2_3' ] );
	} );

	it( 'when no pair fits, only the dragged column snaps', () => {
		// 1/6 + 7/8 = 31/24: no pair of allowed widths adds up to that.
		expect( resizeColumns( [ '1_6', '7_8' ], 0, 0.25 ) ).toEqual( [ '2_5', '7_8' ] );
	} );

	it( 'ignores invalid input', () => {
		expect( resizeColumns( [ 'x', '1_2' ], 0, 0.2 ) ).toEqual( [ 'x', '1_2' ] );
		expect( resizeColumns( [ '1_2', '1_2' ], 0, NaN ) ).toEqual( [ '1_2', '1_2' ] );
		expect( resizeColumns( null, 0, 0.1 ) ).toEqual( [] );
	} );

	it( 'parses and labels fractions', () => {
		expect( parseFraction( '2_3' ) ).toEqual( [ 2, 3 ] );
		expect( parseFraction( '3_2' ) ).toBeNull();
		expect( parseFraction( '' ) ).toBeNull();
		expect( fractionLabel( '5_6' ) ).toBe( '5/6' );
	} );

	it( 'per-device fields and effective widths', () => {
		expect( widthField( 'desktop' ) ).toBe( 'width' );
		expect( widthField( 'tablet' ) ).toBe( 'widthTablet' );
		expect( widthField( 'mobile' ) ).toBe( 'widthMobile' );
		const c = { width: '1_3', widthTablet: '', widthMobile: '' };
		expect( effectiveWidth( c, 'desktop' ) ).toBe( '1_3' );
		expect( effectiveWidth( c, 'tablet' ) ).toBe( '1_3' );
		expect( effectiveWidth( c, 'mobile' ) ).toBe( '1_1' );
		expect( effectiveWidth( { ...c, widthTablet: '1_2', widthMobile: '1_2' }, 'mobile' ) ).toBe( '1_2' );
	} );
} );

describe( 'columnResize (tree)', () => {
	// eslint-disable-next-line import/no-extraneous-dependencies
	const { locate } = require( './tree' );
	const { sampleTree } = require( '../test-utils/editor-config' );
	const { columnResize } = require( './resizeColumns' );

	it( 'writes the device field of both columns and labels the result', () => {
		const r = columnResize( sampleTree(), 'n_00000c02', 'desktop', 0.2, locate );
		expect( r.updates ).toEqual( [
			{ id: 'n_00000c02', patch: { width: '2_3' } },
			{ id: 'n_00000c05', patch: { width: '1_3' } },
		] );
		expect( r.widths ).toEqual( { n_00000c02: '2_3', n_00000c05: '1_3' } );
		expect( r.label ).toBe( '2/3 | 1/3' );
	} );

	it( 'tablet writes widthTablet; mobile starts from the stacked 1/1', () => {
		expect( columnResize( sampleTree(), 'n_00000c02', 'tablet', -0.2, locate ).updates ).toEqual( [
			{ id: 'n_00000c02', patch: { widthTablet: '1_3' } },
			{ id: 'n_00000c05', patch: { widthTablet: '2_3' } },
		] );
		const mobile = columnResize( sampleTree(), 'n_00000c02', 'mobile', -0.5, locate );
		expect( mobile.updates ).toEqual( [ { id: 'n_00000c02', patch: { widthMobile: '1_2' } } ] );
	} );

	it( 'no change: no updates; not a column: null', () => {
		expect( columnResize( sampleTree(), 'n_00000c02', 'desktop', 0.01, locate ).updates ).toEqual( [] );
		expect( columnResize( sampleTree(), 'n_00000c03', 'desktop', 0.2, locate ) ).toBeNull();
	} );
} );
