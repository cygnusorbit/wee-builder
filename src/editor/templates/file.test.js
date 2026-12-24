import { templateFile, templateFileName, parseTemplateFile, countNodes, FILE_FORMAT } from './file';

const template = {
	title: 'My page',
	kind: 'page',
	tree: { version: 1, root: [ { id: 'n_1', type: 'container', content: {}, children: [ { id: 'n_2', type: 'column', content: { width: '1_1' }, children: [] } ] } ] },
};

describe( 'template file', () => {
	it( 'writes no ids and reads back the same template', () => {
		const file = templateFile( template );
		expect( file.format ).toBe( FILE_FORMAT );
		expect( JSON.stringify( file ) ).not.toContain( 'n_1' );
		const back = parseTemplateFile( JSON.stringify( file ) );
		expect( back ).toEqual( { title: 'My page', kind: 'page', tree: file.tree } );
		expect( countNodes( back.tree.root ) ).toBe( 2 );
	} );

	it( 'reads a file that starts with a byte order mark', () => {
		expect( parseTemplateFile( '\uFEFF' + JSON.stringify( templateFile( template ) ) ) ).not.toBeNull();
	} );

	it( 'refuses other files', () => {
		[ 'not json', '[]', '{}', '{"format":"other","version":1,"tree":{"root":[1]}}', JSON.stringify( { format: FILE_FORMAT, version: 2, tree: { root: [ {} ] } } ), JSON.stringify( { format: FILE_FORMAT, version: 1, tree: { root: [] } } ) ].forEach( ( text ) => expect( parseTemplateFile( text ) ).toBeNull() );
	} );

	it( 'names the file after the title in any language', () => {
		expect( templateFileName( 'ZapPopPop Pricing (final)' ) ).toBe( 'zappoppop-pricing-final.json' );
		expect( templateFileName( 'หน้าราคา' ) ).toBe( 'หน้าราคา.json' );
		expect( templateFileName( '///' ) ).toBe( 'template.json' );
	} );
} );
