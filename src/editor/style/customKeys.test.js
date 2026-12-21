/**
 * Guard (patch 821): every wee* custom style key the PHP Style\\Compiler accepts
 * must be editable in the Style tab and previewed live by compile.js.
 */
import fs from 'fs';
import path from 'path';
import { styleGroups } from './styleGroups';
import { elementorSections } from './elementorSections';
import { compileStyle } from './compile';

const php = fs.readFileSync( path.resolve( __dirname, '../../Style/Compiler.php' ), 'utf8' );
const pairs = [ ...php.matchAll( /'(wee[A-Z][A-Za-z]*)'\s*=>\s*'(--[a-z-]+)'/g ) ];
const phpKeys = pairs.map( ( m ) => m[ 1 ] );

describe( 'custom style keys are editable', () => {
	test( 'the Compiler has custom keys to guard', () => {
		expect( phpKeys.length ).toBeGreaterThanOrEqual( 8 );
	} );

	test.each( phpKeys )( '%s has a Style tab field', ( key ) => {
		const inGroup = Object.values( styleGroups() ).some( ( g ) => g.fields.some( ( f ) => f.key === key ) );
		const inSection = elementorSections().some( ( s ) => s.fields.some( ( f ) => f.key === key ) );
		expect( inGroup ).toBe( true );
		expect( inSection ).toBe( true );
	} );

	test.each( pairs.map( ( m ) => [ m[ 1 ], m[ 2 ] ] ) )( '%s previews live as %s', ( key, variable ) => {
		const css = compileStyle( '.x', { desktop: { [ key ]: '7' } } );
		expect( css ).toContain( variable + ':7' );
	} );
} );
