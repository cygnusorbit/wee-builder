/**
 * The PHP port (WeeBuilder\Support\SafeUrl) is tested against the same
 * cases in tests/fixtures/safe-url/cases.json ([ input, expected ] pairs).
 * This test keeps that file true for the JavaScript version.
 */
const fs = require( 'fs' );
const path = require( 'path' );

import { safeHref, richtextHref, ksesProtocol } from './safeHref';

const CASES = JSON.parse(
	fs.readFileSync(
		path.resolve( __dirname, '../../../tests/fixtures/safe-url/cases.json' ),
		'utf8'
	)
);

describe( 'safeHref shared fixture', () => {
	it( 'has cases', () => {
		expect( CASES.length ).toBeGreaterThan( 100 );
	} );

	it( 'matches every expected value', () => {
		const wrong = CASES.filter( ( [ input, expected ] ) => safeHref( input ) !== expected );
		expect( wrong ).toEqual( [] );
	} );

	it( 'matches every expected rich-text href (third value, else the second)', () => {
		const wrong = CASES.filter(
			( [ input, expected, rich ] ) => richtextHref( input ) !== ( rich === undefined ? expected : rich )
		);
		expect( wrong ).toEqual( [] );
		expect( CASES.filter( ( c ) => c.length === 3 ).length ).toBeGreaterThan( 100 );
	} );

	it( 'ksesProtocol keeps what WordPress keeps and flags a cut-down value', () => {
		expect( ksesProtocol( 'https://x.test/a:b' ) ).toBe( 'https://x.test/a:b' );
		expect( ksesProtocol( 'HTTPS://x.test/' ) ).toBe( 'https://x.test/' );
		expect( ksesProtocol( 'mailto: a@b.c' ) ).toBe( 'mailto:a@b.c' );
		expect( ksesProtocol( '/search/?q=a:b' ) ).toBe( '/search/?q=a:b' );
		expect( ksesProtocol( 'javascript:alert(1)' ) ).toBeNull();
		expect( ksesProtocol( '/wiki/Category:Foo' ) ).toBeNull();
		expect( ksesProtocol( 'ht%74ps://x.test/' ) ).toBeNull();
		expect( richtextHref( 'javascript:alert(1)' ) ).toBe( '' );
		expect( richtextHref( 'alert(1)' ) ).toBe( 'alert(1)' );
	} );
} );
