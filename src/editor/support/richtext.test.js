/**
 * Richtext sanitiser: the shared parity fixture (also read by PHPUnit
 * RichtextParityTest) plus plain text helpers.
 */
import fs from 'fs';
import path from 'path';
import { sanitizeRichText, plainText, escapeText, RICHTEXT_TAGS } from './richtext';

const fixture = JSON.parse(
	fs.readFileSync( path.join( __dirname, '../../../tests/fixtures/model/richtext-cases.json' ), 'utf8' )
);

describe( 'sanitizeRichText (parity fixture)', () => {
	it( 'uses the same allow-list as the server', () => {
		expect( JSON.parse( JSON.stringify( RICHTEXT_TAGS ) ) ).toEqual( fixture.allowedTags );
	} );

	it.each( fixture.cases.map( ( c ) => [ c.name, c ] ) )( '%s', ( name, c ) => {
		expect( sanitizeRichText( c.input ) ).toBe( c.expected );
	} );

	it.each( fixture.jsStricter.map( ( c ) => [ c.name, c ] ) )( 'stricter: %s', ( name, c ) => {
		expect( sanitizeRichText( c.input ) ).toBe( c.expected );
	} );

	it( 'is idempotent on every case', () => {
		[ ...fixture.cases, ...fixture.jsStricter ].forEach( ( c ) => {
			expect( sanitizeRichText( c.expected ) ).toBe( c.expected );
		} );
	} );

	it( 'never runs or loads anything while parsing', () => {
		window.__weeHit = false;
		sanitizeRichText( '<img src="x" onerror="window.__weeHit=true"><svg onload="window.__weeHit=true"></svg>' );
		expect( window.__weeHit ).toBe( false );
	} );

	it( 'returns an empty string for empty input', () => {
		expect( sanitizeRichText( '' ) ).toBe( '' );
		expect( sanitizeRichText( null ) ).toBe( '' );
	} );
} );

describe( 'plain text helpers', () => {
	it( 'plainText collapses whitespace and no-break spaces like sanitize_text_field', () => {
		expect( plainText( '  Hello\n\tbig  world  ' ) ).toBe( 'Hello big world' );
		expect( plainText( null ) ).toBe( '' );
	} );

	it( 'escapeText escapes markup and keeps line breaks', () => {
		expect( escapeText( 'a < b & c\nd' ) ).toBe( 'a &lt; b &amp; c<br>d' );
	} );
} );
