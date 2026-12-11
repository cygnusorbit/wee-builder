/**
 * Global styles cleaning: tests/fixtures/model/global-styles-cases.json is
 * shared with PHPUnit (tests/Style/GlobalStylesTest.php).
 */
import { sanitizeGlobalStyles, slugify, freeSlug, tokenValue, normalizeTheme, cleanSize, cleanFontStack } from './model';

const fixture = require( '../../../tests/fixtures/model/global-styles-cases.json' );

describe( 'global styles parity with PHP', () => {
	it( 'has cases', () => {
		expect( fixture.cases.length ).toBeGreaterThanOrEqual( 10 );
	} );

	it.each( fixture.cases.map( ( c ) => [ c.name, c ] ) )( '%s', ( name, c ) => {
		expect( sanitizeGlobalStyles( c.input ) ).toEqual( c.expected );
	} );
} );

describe( 'global style helpers', () => {
	it( 'token values', () => {
		expect( tokenValue( 'colors', 'primary' ) ).toBe( 'var(--wee-color-primary)' );
		expect( tokenValue( 'fonts', 'body' ) ).toBe( 'var(--wee-font-body)' );
		expect( tokenValue( 'sizes', 'xl' ) ).toBe( 'var(--wee-size-xl)' );
	} );

	it( 'slugs', () => {
		expect( slugify( ' Brand  Blue! ' ) ).toBe( 'brand-blue' );
		expect( freeSlug( [ { slug: 'color' }, { slug: 'color-2' } ], 'color' ) ).toBe( 'color-3' );
		expect( freeSlug( [], 'Bad Slug' ) ).toBe( 'item' );
	} );

	it( 'sizes and stacks', () => {
		expect( cleanSize( 'clamp(1rem, 2vw + 1rem, 3rem)' ) ).toBe( 'clamp(1rem, 2vw + 1rem, 3rem)' );
		expect( cleanSize( 'calc(1rem + attr(x))' ) ).toBeNull();
		expect( cleanFontStack( 'Inter, "Helvetica Neue", Sans-Serif' ) ).toBe( 'Inter, Helvetica Neue, sans-serif' );
	} );

	it( 'theme tokens keep only preset variables', () => {
		expect(
			normalizeTheme( {
				colors: [ { slug: 'base', name: 'Base', value: 'var(--wp--preset--color--base)', color: '#fff' }, { slug: 'x', value: 'red' } ],
				fonts: 'nope',
			} )
		).toEqual( {
			colors: [ { slug: 'base', name: 'Base', value: 'var(--wp--preset--color--base)', color: '#fff' } ],
			fonts: [],
			sizes: [],
		} );
	} );
} );

// wee-patch-208-tests
describe( 'typography set fields on font tokens', () => {
	const { sanitizeGlobalStyles } = require( './model' );
	it( 'keeps valid optional fields and drops invalid ones', () => {
		const out = sanitizeGlobalStyles( {
			fonts: [
				{ slug: 'h', name: 'Headings', stack: 'Inter, sans-serif', backup: "Arial, Helvetica, sans-serif", variant: '600', size: '48px', lineHeight: '1.2', letterSpacing: '-0.015em', transform: 'Uppercase' },
				{ slug: 'b', name: 'Body', stack: 'Inter', variant: '650', size: 'url(x)', lineHeight: '99999', letterSpacing: '2', transform: 'blink' },
			],
		} );
		expect( out.fonts[ 0 ] ).toEqual( { slug: 'h', name: 'Headings', stack: 'Inter, sans-serif', backup: 'Arial, Helvetica, sans-serif', variant: '600', size: '48px', lineHeight: '1.2', letterSpacing: '-0.015em', transform: 'uppercase' } );
		expect( out.fonts[ 1 ] ).toEqual( { slug: 'b', name: 'Body', stack: 'Inter' } );
	} );
} );
