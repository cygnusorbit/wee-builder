/**
 * Tests for the JS style compiler. Every shared fixture is asserted byte for
 * byte, plus explicit cases. The same fixtures drive tests/StyleCompilerTest.php.
 */
import fs from 'fs';
import path from 'path';
import { compileStyle, hideStyle, BREAKPOINTS } from './compile';

const FIXTURES = path.resolve( __dirname, '../../../tests/fixtures' );

function load( dir ) {
	const full = path.join( FIXTURES, dir );
	return fs
		.readdirSync( full )
		.filter( ( name ) => name.endsWith( '.json' ) )
		.sort()
		.map( ( name ) => [
			name.replace( /\.json$/, '' ),
			JSON.parse( fs.readFileSync( path.join( full, name ), 'utf8' ) ),
		] );
}

const styleFixtures = load( 'style' );
const hideFixtures = load( 'style-hide' );

describe( 'shared fixtures', () => {
	it( 'finds fixtures', () => {
		expect( styleFixtures.length ).toBeGreaterThanOrEqual( 20 );
		expect( hideFixtures.length ).toBeGreaterThanOrEqual( 6 );
	} );

	test.each( styleFixtures )( 'style fixture %s', ( name, f ) => {
		expect( compileStyle( f.selector, f.style ) ).toBe( f.css );
	} );

	test.each( hideFixtures )( 'hide fixture %s', ( name, f ) => {
		expect( hideStyle( f.selector, f.devices ) ).toBe( f.css );
	} );
} );

describe( 'compileStyle', () => {
	it( 'exposes breakpoints', () => {
		expect( BREAKPOINTS ).toEqual( { tablet: 1024, mobile: 767 } );
	} );

	it( 'handles odd input without throwing', () => {
		for ( const bad of [ null, undefined, 'x', 5, true, [], [ 1 ], Symbol( 's' ) ] ) {
			expect( compileStyle( '.x', bad ) ).toBe( '' );
		}
		expect( compileStyle( '.x', { phone: { color: 'red' } } ) ).toBe( '' );
		expect( compileStyle( null, { desktop: { color: 'red' } } ) ).toBe( '' );
		expect( compileStyle( undefined, {} ) ).toBe( '' );
	} );

	it( 'compiles simple devices', () => {
		expect( compileStyle( '.x', { tablet: { padding: '4px' } } ) ).toBe(
			'@media (max-width:1024px){.x{padding:4px}}'
		);
		expect( compileStyle( '.x', { desktop: { padding: '10px 20px' } } ) ).toBe(
			'.x{padding:10px 20px}'
		);
	} );

	it( 'drops CSS injection', () => {
		expect(
			compileStyle( '.x', { desktop: { color: 'red;} body{display:none' } } )
		).toBe( '' );
	} );

	it( 'does not read inherited keys', () => {
		const style = Object.create( { desktop: { color: 'red' } } );
		expect( compileStyle( '.x', style ) ).toBe( '' );
		const props = Object.create( { color: 'red' } );
		expect( compileStyle( '.x', { desktop: props } ) ).toBe( '' );
	} );

	it( 'accepts only safe integers and not -0', () => {
		expect( compileStyle( '.x', { desktop: { gap: 0 } } ) ).toBe( '.x{gap:0}' );
		expect( compileStyle( '.x', { desktop: { gap: -0 } } ) ).toBe( '' );
		expect( compileStyle( '.x', { desktop: { gap: 1.5 } } ) ).toBe( '' );
		expect( compileStyle( '.x', { desktop: { gap: NaN } } ) ).toBe( '' );
		expect( compileStyle( '.x', { desktop: { gap: Infinity } } ) ).toBe( '' );
		expect( compileStyle( '.x', { desktop: { gap: 9007199254740992 } } ) ).toBe( '' );
		expect( compileStyle( '.x', { desktop: { gap: 9007199254740991 } } ) ).toBe(
			'.x{gap:9007199254740991}'
		);
		expect( compileStyle( '.x', { desktop: { gap: BigInt( 5 ) } } ) ).toBe( '' );
	} );

	it( 'does not hang on cyclic input', () => {
		const style = { desktop: {} };
		style.desktop.self = style;
		style.desktop.padding = style;
		expect( compileStyle( '.x', style ) ).toBe( '' );
	} );

	it( 'never throws on a hostile object', () => {
		const style = {
			get desktop() {
				throw new Error( 'boom' );
			},
		};
		expect( compileStyle( '.x', style ) ).toBe( '' );
	} );

	it( 'rejects unsafe selectors', () => {
		const style = { desktop: { color: 'red' } };
		expect( compileStyle( '', style ) ).toBe( '' );
		expect( compileStyle( '   ', style ) ).toBe( '' );
		expect( compileStyle( '.x\n.y', style ) ).toBe( '' );
		expect( compileStyle( '.x\n', style ) ).toBe( '' );
		expect( compileStyle( '.x\t', style ) ).toBe( '' );
		expect( compileStyle( '.x ', style ) ).toBe( '' );
		expect( compileStyle( '.é', style ) ).toBe( '' );
		expect( compileStyle( '.x{', style ) ).toBe( '' );
	} );
} );

describe( 'hideStyle', () => {
	it( 'hides on mobile', () => {
		expect( hideStyle( '.x', [ 'mobile' ] ) ).toBe(
			'@media (max-width:767px){.x{display:none}}'
		);
	} );

	it( 'orders devices and ignores junk', () => {
		expect( hideStyle( '.x', [ 'mobile', 'desktop', 'mobile', 'Tablet', 5, null ] ) ).toBe(
			'@media (min-width:1025px){.x{display:none}}' +
				'@media (max-width:767px){.x{display:none}}'
		);
	} );

	it( 'returns empty for bad input', () => {
		expect( hideStyle( '.x', null ) ).toBe( '' );
		expect( hideStyle( '.x', 'mobile' ) ).toBe( '' );
		expect( hideStyle( '.x', [] ) ).toBe( '' );
		expect( hideStyle( '', [ 'mobile' ] ) ).toBe( '' );
		expect( hideStyle( '.a\nb', [ 'mobile' ] ) ).toBe( '' );
	} );
} );
