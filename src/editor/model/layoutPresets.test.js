/**
 * The editor's layout presets must equal tests/fixtures/layout/presets.json
 * (LayoutPresetsTest.php checks the PHP copy against the same file).
 */
import fs from 'fs';
import path from 'path';
import { PRESETS, buildPreset, presetColumns, randomId } from './layoutPresets';

const FIXTURE = path.resolve( __dirname, '../../../tests/fixtures/layout/presets.json' );
const fixture = JSON.parse( fs.readFileSync( FIXTURE, 'utf8' ) );

function gcd( a, b ) {
	return b === 0 ? a : gcd( b, a % b );
}

describe( 'layout presets', () => {
	it( 'match the shared fixture exactly (order included)', () => {
		expect( JSON.parse( JSON.stringify( PRESETS ) ) ).toEqual( fixture.presets );
		expect( PRESETS.length ).toBe( 10 );
	} );

	it( 'only use known widths and add up to exactly 1', () => {
		for ( const preset of PRESETS ) {
			let num = 0;
			let den = 1;
			for ( const f of preset.columns ) {
				expect( fixture.widths ).toContain( f );
				const [ n, d ] = f.split( '_' ).map( Number );
				num = num * d + n * den;
				den = den * d;
				const g = gcd( num, den );
				num /= g;
				den /= g;
			}
			expect( [ preset.key, num, den ] ).toEqual( [ preset.key, 1, 1 ] );
		}
	} );

	it( 'builds a container with empty columns', () => {
		let i = 0;
		const makeId = () => 'n_' + String( ++i ).padStart( 8, '0' );
		expect( buildPreset( '2_3-1_3', makeId ) ).toEqual( {
			id: 'n_00000001',
			type: 'container',
			content: {},
			style: {},
			advanced: { hideOn: [], cssId: '', cssClass: '' },
			children: [
				{ id: 'n_00000002', type: 'column', content: { width: '2_3' }, style: {}, advanced: { hideOn: [], cssId: '', cssClass: '' }, children: [] },
				{ id: 'n_00000003', type: 'column', content: { width: '1_3' }, style: {}, advanced: { hideOn: [], cssId: '', cssClass: '' }, children: [] },
			],
		} );
		expect( buildPreset( 'nope' ) ).toBe( null );
		expect( presetColumns( '1_4-1_2-1_4' ) ).toEqual( [ '1_4', '1_2', '1_4' ] );
	} );

	it( 'makes random ids in the node id format', () => {
		const ids = new Set();
		for ( let n = 0; n < 50; n++ ) {
			const id = randomId();
			expect( id ).toMatch( /^n_[0-9a-f]{8}$/ );
			ids.add( id );
		}
		expect( ids.size ).toBeGreaterThan( 45 );
		const node = buildPreset( '1_5-1_5-1_5-1_5-1_5' );
		expect( node.children.length ).toBe( 5 );
		expect( new Set( [ node.id, ...node.children.map( ( c ) => c.id ) ] ).size ).toBe( 6 );
	} );
} );
