/**
 * Project rule: every on/off control is a slide toggle. Fails when any
 * editor source file (tests excluded) uses a checkbox.
 */
const fs = require( 'fs' );
const path = require( 'path' );

const EDITOR = path.resolve( __dirname, '..' );
const FORBIDDEN = [
	/type\s*=\s*["']checkbox["']/i,
	/type\s*:\s*["']checkbox["']/i,
	/CheckboxControl/,
	/role\s*=\s*["']checkbox["']/i,
	/setAttribute\(\s*["']type["']\s*,\s*["']checkbox["']/i,
];

function sources( dir ) {
	return fs.readdirSync( dir, { withFileTypes: true } ).flatMap( ( entry ) => {
		const full = path.join( dir, entry.name );
		if ( entry.isDirectory() ) {
			return sources( full );
		}
		return /\.(js|jsx|ts|tsx|css)$/.test( entry.name ) && ! /\.test\.[jt]sx?$/.test( entry.name ) ? [ full ] : [];
	} );
}

describe( 'no checkboxes in the editor', () => {
	const files = sources( EDITOR );

	it( 'scans the editor sources', () => {
		expect( files.length ).toBeGreaterThan( 30 );
		expect( files.some( ( f ) => f.endsWith( 'SlideToggle.js' ) ) ).toBe( true );
	} );

	it( 'finds no checkbox anywhere', () => {
		const offenders = [];
		for ( const file of files ) {
			const text = fs.readFileSync( file, 'utf8' );
			FORBIDDEN.forEach( ( re ) => {
				if ( re.test( text ) ) {
					offenders.push( path.relative( EDITOR, file ) + ' ' + re );
				}
			} );
		}
		expect( offenders ).toEqual( [] );
	} );

	it( 'the scanner catches a checkbox', () => {
		expect( FORBIDDEN.some( ( re ) => re.test( '<input type="checkbox" />' ) ) ).toBe( true );
		expect( FORBIDDEN.some( ( re ) => re.test( "{ type: 'checkbox' }" ) ) ).toBe( true );
		expect( FORBIDDEN.some( ( re ) => re.test( 'CheckboxControl' ) ) ).toBe( true );
	} );
} );
