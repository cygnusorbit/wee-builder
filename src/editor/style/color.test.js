import { parseColor, formatColor, detectFormat, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, alphaPercent } from './color';

describe( 'parseColor', () => {
	it( 'reads every hex form', () => {
		expect( parseColor( '#abc' ) ).toEqual( { r: 170, g: 187, b: 204, a: 1 } );
		expect( parseColor( '#A1B2C3' ) ).toEqual( { r: 161, g: 178, b: 195, a: 1 } );
		expect( parseColor( '#ff000080' ) ).toEqual( { r: 255, g: 0, b: 0, a: 0.502 } );
		expect( parseColor( '#f008' ).a ).toBe( 0.533 );
	} );
	it( 'reads rgb, hsl and transparent', () => {
		expect( parseColor( 'rgb(10, 20, 30)' ) ).toEqual( { r: 10, g: 20, b: 30, a: 1 } );
		expect( parseColor( 'rgba(10 20 30 / 50%)' ) ).toEqual( { r: 10, g: 20, b: 30, a: 0.5 } );
		expect( parseColor( 'rgb(100%, 0%, 0%)' ) ).toEqual( { r: 255, g: 0, b: 0, a: 1 } );
		expect( parseColor( 'hsl(120, 100%, 50%)' ) ).toEqual( { r: 0, g: 255, b: 0, a: 1 } );
		expect( parseColor( 'hsla(0, 100%, 50%, 0.25)' ) ).toEqual( { r: 255, g: 0, b: 0, a: 0.25 } );
		expect( parseColor( 'transparent' ) ).toEqual( { r: 0, g: 0, b: 0, a: 0 } );
	} );
	it( 'returns null for what it cannot read', () => {
		[ '', 'red', 'var(--x)', '#12', '#12345', 'rgb(1,2)', 'rgb(a,b,c)', 'rgba(1,2,3,x)', null, undefined, 5 ].forEach( ( v ) => expect( parseColor( v ) ).toBeNull() );
	} );
} );

describe( 'formatColor', () => {
	const c = { r: 255, g: 128, b: 0, a: 1 };
	it( 'writes hex, adding two digits only when not opaque', () => {
		expect( formatColor( c, 'hex' ) ).toBe( '#ff8000' );
		expect( formatColor( { ...c, a: 0.5 }, 'hex' ) ).toBe( '#ff800080' );
		expect( formatColor( { ...c, a: 0 }, 'hex' ) ).toBe( '#ff800000' );
		expect( formatColor( { ...c, a: 0.5 }, 'hex', true ) ).toBe( '#ff8000' );
	} );
	it( 'writes rgb(a) and hsl(a)', () => {
		expect( formatColor( c, 'rgb' ) ).toBe( 'rgb(255, 128, 0)' );
		expect( formatColor( { ...c, a: 0.5 }, 'rgb' ) ).toBe( 'rgba(255, 128, 0, 0.5)' );
		expect( formatColor( { r: 0, g: 255, b: 0, a: 1 }, 'hsl' ) ).toBe( 'hsl(120, 100%, 50%)' );
		expect( formatColor( { r: 255, g: 0, b: 0, a: 0.25 }, 'hsl' ) ).toBe( 'hsla(0, 100%, 50%, 0.25)' );
	} );
	it( 'output survives the PHP compiler character rules', () => {
		[ 'hex', 'rgb', 'hsl' ].forEach( ( f ) => expect( formatColor( { ...c, a: 0.3 }, f ) ).not.toMatch( /[;{}<>\\/"'[\]]/ ) );
	} );
} );

describe( 'conversions', () => {
	it( 'round trips RGB through HSV and HSL', () => {
		[ { r: 12, g: 200, b: 99 }, { r: 255, g: 0, b: 0 }, { r: 40, g: 40, b: 40 }, { r: 255, g: 255, b: 255 } ].forEach( ( rgb ) => {
			const v = rgbToHsv( rgb );
			expect( hsvToRgb( v.h, v.s, v.v ) ).toEqual( rgb );
			const l = rgbToHsl( rgb );
			const back = hslToRgb( l.h, l.s, l.l );
			[ 'r', 'g', 'b' ].forEach( ( k ) => expect( Math.abs( back[ k ] - rgb[ k ] ) ).toBeLessThanOrEqual( 2 ) );
		} );
	} );
	it( 'detects the written format and the opacity percent', () => {
		expect( detectFormat( 'rgba(1,2,3,.5)' ) ).toBe( 'rgb' );
		expect( detectFormat( 'HSL(1,2%,3%)' ) ).toBe( 'hsl' );
		expect( detectFormat( '#fff' ) ).toBe( 'hex' );
		expect( detectFormat( '' ) ).toBe( 'hex' );
		expect( alphaPercent( 0.456 ) ).toBe( 46 );
		expect( alphaPercent( 2 ) ).toBe( 100 );
	} );
} );
