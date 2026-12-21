/**
 * The Lucide map is trusted markup (it is inserted as raw SVG), so it must
 * only contain geometry, and the PHP copy that renders the page must match it.
 */
const fs = require( 'fs' );
const path = require( 'path' );

import { ICONS, hasIcon, iconLabel } from './lucide';

const PHP_ICON = path.resolve( __dirname, '../../Elements/Core/Icon.php' );

function phpIcons() {
	const source = fs.readFileSync( PHP_ICON, 'utf8' );
	const out = {};
	const re = /^\t\t'([a-z0-9-]+)'\s+=> '([^']*)',$/gm;
	let match;
	while ( ( match = re.exec( source ) ) !== null ) {
		out[ match[ 1 ] ] = match[ 2 ];
	}
	return out;
}

describe( 'lucide icon map', () => {
	const slugs = Object.keys( ICONS );

	it( 'has icons with simple slugs', () => {
		expect( slugs.length ).toBeGreaterThan( 20 );
		for ( const slug of slugs ) {
			expect( slug ).toMatch( /^[a-z0-9-]+$/ );
		}
	} );

	it( 'contains only geometry elements and attributes', () => {
		const tag = /<(\w+)((?:\s+[a-z0-9-]+="[^"<>]*")*)\s*\/>/g;
		const allowedTags = [ 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse' ];
		const allowedAttrs = [ 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'fill', 'stroke' ];
		for ( const slug of slugs ) {
			const markup = ICONS[ slug ];
			expect( markup.replace( tag, '' ) ).toBe( '' );
			for ( const [ , name, attrs ] of markup.matchAll( tag ) ) {
				expect( allowedTags ).toContain( name );
				for ( const [ , attr ] of attrs.matchAll( /([a-z0-9-]+)="/g ) ) {
					expect( allowedAttrs ).toContain( attr );
				}
			}
		}
	} );

	it( 'matches the PHP map in src/Elements/Core/Icon.php exactly', () => {
		expect( phpIcons() ).toEqual( { ...ICONS } );
	} );

	it( 'hasIcon only knows own keys', () => {
		expect( hasIcon( 'star' ) ).toBe( true );
		expect( hasIcon( 'constructor' ) ).toBe( false );
		expect( hasIcon( '__proto__' ) ).toBe( false );
		expect( hasIcon( 5 ) ).toBe( false );
	} );

	it( 'iconLabel makes a readable label', () => {
		expect( iconLabel( 'map-pin' ) ).toBe( 'Map pin' );
	} );
} );
