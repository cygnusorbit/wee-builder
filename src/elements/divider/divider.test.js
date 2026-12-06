/**
 * @jest-environment jsdom
 */
jest.mock(
	'@wordpress/block-editor',
	() => require( '../../editor/test-utils/wp-block-editor-blocks' ),
	{ virtual: true }
);
jest.mock(
	'@wordpress/components',
	() => require( '../../editor/test-utils/wp-components' ),
	{ virtual: true }
);
jest.mock( '@wordpress/blocks', () => ( { registerBlockType: jest.fn() } ), {
	virtual: true,
} );
jest.mock( '../../editor/state/useDevice', () => ( {
	useDevice: jest.fn( () => 'desktop' ),
} ) );


import fs from 'fs';
import path from 'path';
import { registerBlockType } from '@wordpress/blocks';
import { useDevice } from '../../editor/state/useDevice';
import { render, cleanup, click, byRole } from '../../editor/test-utils/dom';
import save from './save';
import Edit from './edit';

const blockJson = JSON.parse(
	fs.readFileSync( path.join( __dirname, 'block.json' ), 'utf8' )
);

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'block.json', () => {
	it( 'is valid and has the required keys', () => {
		expect( blockJson.apiVersion ).toBe( 3 );
		expect( blockJson.name ).toBe( 'wee/divider' );
		expect( blockJson.category ).toBe( 'wee-builder' );
		expect( blockJson.editorScript ).toBe( 'file:./index.js' );
		expect( blockJson.attributes.weeStyle ).toEqual( { type: 'object', default: {} } );
		expect( blockJson.attributes.weeAdvanced ).toEqual( { type: 'object', default: {} } );
	} );
} );

describe( 'save', () => {
	it( 'saves <hr class="wee-divider"/>', () => {
		const { container } = render( save( { attributes: {} } ) );
		expect( container.innerHTML ).toBe( '<hr class="wee-divider">' );
	} );

	it( 'saves no style output whatever the attributes are', () => {
		const { container } = render(
			save( { attributes: { weeStyle: { desktop: { color: 'red' } } } } )
		);
		expect( container.innerHTML ).toBe( '<hr class="wee-divider">' );
	} );
} );

describe( 'edit', () => {
	const renderEdit = ( attributes ) =>
		render(
			<Edit
				attributes={ { weeStyle: {}, weeAdvanced: {}, ...attributes } }
				setAttributes={ jest.fn() }
				clientId="abc-123"
			/>
		);

	it( 'renders an hr with the element and edit classes and the base look', () => {
		const { container } = renderEdit( {} );
		const rule = container.querySelector( 'hr.wee-divider' );
		expect( rule ).not.toBeNull();
		expect( rule.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
		expect( container.querySelector( 'style' ).textContent ).toContain(
			'border-top:1px solid currentColor'
		);
	} );

	it( 'offers the Color, Size and Spacing style groups', () => {
		const { container } = renderEdit( {} );
		click( byRole( container, 'tab' ).find( ( t ) => t.textContent === 'Style' ) );
		expect(
			Array.from( container.querySelectorAll( 'section > h2' ) ).map( ( h ) => h.textContent )
		).toEqual( [ 'Color', 'Size', 'Spacing' ] );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/divider with edit and save', () => {
		require( './index' );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/divider' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
