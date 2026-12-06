/**
 * Hygiene guard: a virtual jest.mock of a package that is actually installed
 * is unreliable (cold-cache runs can hand the code the real module). Virtual
 * mocks are only allowed for packages missing from node_modules.
 */
const fs = require( 'fs' );
const path = require( 'path' );

const SRC = path.resolve( __dirname, '../..' );
const ROOT = path.resolve( SRC, '..' );
const MOCK_CALL = 'jest' + '.mock(';

function testFiles( dir ) {
	return fs.readdirSync( dir, { withFileTypes: true } ).flatMap( ( entry ) => {
		const full = path.join( dir, entry.name );
		if ( entry.isDirectory() ) {
			return testFiles( full );
		}
		return entry.name.endsWith( '.test.js' ) ? [ full ] : [];
	} );
}

function isInstalled( name ) {
	try {
		require.resolve( name, { paths: [ ROOT ] } );
		return true;
	} catch ( e ) {
		// Fall through to the directory check (packages with strict exports).
	}
	return fs.existsSync( path.join( ROOT, 'node_modules', ...name.split( '/' ) ) );
}

function virtualMocks( source ) {
	return source
		.split( MOCK_CALL )
		.slice( 1 )
		.map( ( chunk ) => {
			const match = chunk.match( /^\s*(['"])([^'"]+)\1/ );
			return match && /virtual\s*:\s*true/.test( chunk )
				? match[ 2 ]
				: null;
		} )
		.filter( Boolean );
}

describe( 'jest mock hygiene', () => {
	const files = testFiles( SRC ).filter( ( f ) => f !== __filename );

	it( 'finds test files', () => {
		// P0 left five test files under src/ besides this one.
		expect( files.length ).toBeGreaterThan( 3 );
	} );

	it( 'keeps no Gutenberg test stand-ins (retired in P5; the editor uses no Gutenberg packages)', () => {
		const left = fs.readdirSync( __dirname ).filter( ( name ) => /^wp-(block-editor|components)/.test( name ) );
		expect( left ).toEqual( [] );
		const mocked = files.filter( ( f ) => /@wordpress\/(block-editor|components|blocks|editor|edit-post)['"]/.test( fs.readFileSync( f, 'utf8' ).split( MOCK_CALL ).slice( 1 ).join( MOCK_CALL ) ) );
		expect( mocked.map( ( f ) => path.relative( ROOT, f ) ) ).toEqual( [] );
	} );

	it( 'never uses a virtual mock for an installed package', () => {
		const offenders = [];
		for ( const file of files ) {
			for ( const name of virtualMocks( fs.readFileSync( file, 'utf8' ) ) ) {
				if ( isInstalled( name ) ) {
					offenders.push( path.relative( ROOT, file ) + ' -> ' + name );
				}
			}
		}
		expect( offenders ).toEqual( [] );
	} );
} );
