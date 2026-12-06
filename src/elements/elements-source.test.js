/**
 * Project rule: on/off options are slide toggles (ToggleControl), never
 * checkboxes. Scans the source of every element (tests excluded).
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

describe( 'element source follows the slide-toggle rule', () => {
	const files = sourceFiles( __dirname );

	it( 'finds the source of every element', () => {
		for ( const name of [
			'container',
			'heading',
			'text',
			'button',
			'image',
			'icon',
			'spacer',
			'divider',
		] ) {
			const own = files.filter( ( f ) =>
				f.includes( path.sep + name + path.sep )
			);
			expect( own.length ).toBeGreaterThanOrEqual( 4 );
		}
	} );

	it( 'never imports or renders CheckboxControl or a checkbox input', () => {
		for ( const file of files ) {
			const source = fs.readFileSync( file, 'utf8' );
			expect( { file, hit: source.includes( 'CheckboxControl' ) } ).toEqual( {
				file,
				hit: false,
			} );
			expect( { file, hit: /type=["']checkbox["']/.test( source ) } ).toEqual( {
				file,
				hit: false,
			} );
		}
	} );

	it( 'uses ToggleControl for Open in new tab', () => {
		const edit = fs.readFileSync(
			path.join( __dirname, 'button', 'edit.js' ),
			'utf8'
		);
		expect( edit ).toContain( 'ToggleControl' );
	} );
} );
