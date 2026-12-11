import { cleanCustomFonts, cleanFontUrl, cleanCustomFontName, sanitizeGlobalStyles } from './model';

describe( 'custom fonts (wee-patch-211-tests)', () => {
	it( 'cleans names and urls', () => {
		expect( cleanCustomFontName( ' My  Font-1 ' ) ).toBe( 'My Font-1' );
		expect( cleanCustomFontName( 'Baloo 2' ) ).toBeNull();
		expect( cleanCustomFontName( '' ) ).toBeNull();
		expect( cleanFontUrl( 'https://x.test/a.woff2' ) ).toBe( 'https://x.test/a.woff2' );
		expect( cleanFontUrl( '/wp-content/uploads/a.woff' ) ).toBe( '/wp-content/uploads/a.woff' );
		expect( cleanFontUrl( '//evil.test/a.woff' ) ).toBeNull();
		expect( cleanFontUrl( 'javascript:alert(1)' ) ).toBeNull();
		expect( cleanFontUrl( 'https://x.test/a").woff' ) ).toBeNull();
	} );

	it( 'keeps only complete fonts with defaults', () => {
		const out = cleanCustomFonts( [
			{ name: 'Acme', woff2: 'https://x.test/a.woff2', ttf: '/a.ttf' },
			{ name: 'NoFiles' },
			{ name: 'Bad name!', woff: '/a.woff' },
			{ name: 'Acme', weight: '700', style: 'italic', woff: '/b.woff' },
		] );
		expect( out ).toEqual( [
			{ name: 'Acme', weight: '400', style: 'normal', woff2: 'https://x.test/a.woff2', ttf: '/a.ttf' },
			{ name: 'Acme', weight: '700', style: 'italic', woff: '/b.woff' },
		] );
	} );

	it( 'is left out of the tokens when empty', () => {
		expect( 'customFonts' in sanitizeGlobalStyles( {} ) ).toBe( false );
		expect( sanitizeGlobalStyles( { customFonts: [ { name: 'A', woff: '/a.woff' } ] } ).customFonts ).toHaveLength( 1 );
	} );
} );
