/**
 * Tests for the column layout CSS. Every case of the shared fixture
 * tests/fixtures/layout/column-css.json is asserted byte for byte; the same
 * fixture drives tests/ColumnCssTest.php, so PHP and JS cannot drift.
 */
import fs from 'fs';
import path from 'path';
import { columnCss, basis, width, WIDTHS, DEFAULT_GAP } from './columnCss';

const FIXTURE = path.resolve( __dirname, '../../../tests/fixtures/layout/column-css.json' );
const PRESETS = path.resolve( __dirname, '../../../tests/fixtures/layout/presets.json' );
const fixture = JSON.parse( fs.readFileSync( FIXTURE, 'utf8' ) );
const cases = fixture.cases.map( ( c ) => [ c.name, c ] );

// Exact rational arithmetic on the emitted basis: value = a% + b px, kept as
// fractions so "adds up to 100%" is checked without floating point.
function gcd( a, b ) {
	return b === 0 ? Math.abs( a ) : gcd( b, a % b );
}
function frac( n, d ) {
	const g = gcd( n, d ) || 1;
	return [ n / g, d / g ];
}
function add( x, y ) {
	return frac( x[ 0 ] * y[ 1 ] + y[ 0 ] * x[ 1 ], x[ 1 ] * y[ 1 ] );
}
function parseBasis( value ) {
	if ( value === '100%' ) {
		return { pct: [ 100, 1 ], px: [ 0, 1 ] };
	}
	let m = value.match( /^calc\(100% \* (\d+) \/ (\d+)\)$/ );
	if ( m ) {
		return { pct: frac( 100 * m[ 1 ], +m[ 2 ] ), px: [ 0, 1 ] };
	}
	m = value.match( /^calc\(100% \* (\d+) \/ (\d+) - (\d+)px \* (\d+) \/ (\d+)\)$/ );
	if ( ! m ) {
		throw new Error( 'unparsed basis ' + value );
	}
	return { pct: frac( 100 * m[ 1 ], +m[ 2 ] ), px: frac( -m[ 3 ] * m[ 4 ], +m[ 5 ] ) };
}

describe( 'shared fixture', () => {
	it( 'has cases', () => {
		expect( cases.length ).toBeGreaterThanOrEqual( 50 );
	} );

	test.each( cases )( 'column-css: %s', ( name, c ) => {
		expect( columnCss( c.selector, c.spec ) ).toBe( c.css );
	} );
} );

describe( 'columnCss', () => {
	it( 'uses the PHP width list and default gap', () => {
		expect( [ ...WIDTHS ] ).toEqual( JSON.parse( fs.readFileSync( PRESETS, 'utf8' ) ).widths );
		expect( DEFAULT_GAP ).toBe( 20 );
	} );

	it( 'writes the documented formula', () => {
		expect( basis( '1_3', 20 ) ).toBe( 'calc(100% * 1 / 3 - 20px * 2 / 3)' );
		expect( basis( '2_3', 20 ) ).toBe( 'calc(100% * 2 / 3 - 20px * 1 / 3)' );
		expect( basis( '1_2', 0 ) ).toBe( 'calc(100% * 1 / 2)' );
		expect( basis( '1_1', 50 ) ).toBe( '100%' );
		expect( width( '9_9', '1_1' ) ).toBe( '1_1' );
	} );

	it( 'makes every preset row add up to exactly 100% at gap 0, 20 and 37', () => {
		const presets = JSON.parse( fs.readFileSync( PRESETS, 'utf8' ) ).presets;
		for ( const gap of [ 0, 20, 37 ] ) {
			for ( const preset of presets ) {
				let pct = [ 0, 1 ];
				let px = frac( gap * ( preset.columns.length - 1 ), 1 );
				for ( const w of preset.columns ) {
					const b = parseBasis( basis( w, gap ) );
					pct = add( pct, b.pct );
					px = add( px, b.px );
				}
				expect( [ preset.key, gap, pct, px ] ).toEqual( [ preset.key, gap, [ 100, 1 ], [ 0, 1 ] ] );
			}
		}
	} );

	it( 'never emits markup or quotes for hostile input', () => {
		const css = columnCss( '.a', { width: '</style>', widthTablet: '"', gap: '1;}', spacing: {} } );
		expect( css ).toBe( '.a{flex:0 0 100%}' );
		expect( columnCss( '.a', null ) ).toBe( '' );
		expect( columnCss( 5, {} ) ).toBe( '' );
	} );
} );
