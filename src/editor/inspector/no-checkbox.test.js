/**
 * Project rule: on/off options are slide toggles (ToggleControl), never
 * checkboxes. Scans the inspector source (tests excluded).
 */
import fs from 'fs';
import path from 'path';

function sourceFiles( dir ) {
	return fs.readdirSync( dir, { withFileTypes: true } ).flatMap( ( entry ) => {
		const full = path.join( dir, entry.name );
		if ( entry.isDirectory() ) {
			return sourceFiles( full );
		}
		return entry.name.endsWith( '.js' ) && ! entry.name.endsWith( '.test.js' )
			? [ full ]
			: [];
	} );
}

describe( 'inspector source follows the slide-toggle rule', () => {
	const files = sourceFiles( __dirname );

	it( 'finds the inspector source files', () => {
		expect( files.length ).toBeGreaterThanOrEqual( 10 );
	} );

	it( 'never uses CheckboxControl or checkbox inputs', () => {
		for ( const file of files ) {
			const source = fs.readFileSync( file, 'utf8' );
			expect( { file, hit: source.includes( 'CheckboxControl' ) } ).toEqual( { file, hit: false } );
			expect( { file, hit: /type=["']checkbox["']/.test( source ) } ).toEqual( { file, hit: false } );
		}
	} );

	it( 'uses ToggleControl for the on/off options', () => {
		const advanced = fs.readFileSync(
			path.join( __dirname, 'controls', 'AdvancedControl.js' ),
			'utf8'
		);
		expect( advanced ).toContain( 'ToggleControl' );
		const spacing = fs.readFileSync(
			path.join( __dirname, 'controls', 'SpacingControl.js' ),
			'utf8'
		);
		expect( spacing ).toContain( 'ToggleControl' );
	} );
} );
