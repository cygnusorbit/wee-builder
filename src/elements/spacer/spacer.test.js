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
import { compileStyle } from '../../editor/style/compile';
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
		expect( blockJson.name ).toBe( 'wee/spacer' );
		expect( blockJson.category ).toBe( 'wee-builder' );
		expect( blockJson.textdomain ).toBe( 'wee-builder' );
		expect( blockJson.editorScript ).toBe( 'file:./index.js' );
		expect( blockJson.render ).toBeUndefined();
		expect( blockJson.attributes ).toEqual( {
			weeStyle: { type: 'object', default: {} },
			weeAdvanced: { type: 'object', default: {} },
		} );
	} );
} );

describe( 'save', () => {
	it( 'saves <div class="wee-spacer" aria-hidden="true"></div>', () => {
		const { container } = render( save( { attributes: {} } ) );
		expect( container.innerHTML ).toBe(
			'<div class="wee-spacer" aria-hidden="true"></div>'
		);
	} );

	it( 'saves no style output whatever the attributes are', () => {
		const { container } = render(
			save( {
				attributes: {
					weeStyle: { desktop: { minHeight: '120px' } },
					weeAdvanced: { cssId: 'x', cssClass: 'extra' },
				},
			} )
		);
		expect( container.innerHTML ).toBe(
			'<div class="wee-spacer" aria-hidden="true"></div>'
		);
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

	it( 'renders the box with the element and edit classes', () => {
		const { container } = renderEdit( {} );
		const box = container.querySelector( '.wee-spacer' );
		expect( box ).not.toBeNull();
		expect( box.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
		expect( box.getAttribute( 'aria-hidden' ) ).toBe( 'true' );
	} );

	it( 'previews a 40px default and lets minHeight override it', () => {
		const weeStyle = { desktop: { minHeight: '90px' } };
		const { container } = renderEdit( { weeStyle } );
		const css = container.querySelector( 'style' ).textContent;
		const base = css.indexOf( 'min-height:40px' );
		const custom = css.indexOf( 'min-height:90px' );
		expect( base ).toBeGreaterThanOrEqual( 0 );
		expect( custom ).toBeGreaterThan( base );
		expect( css ).toContain( compileStyle( '.wee-edit-abc-123', weeStyle ) );
	} );

	it( 'offers the Size and Spacing style groups (Min height lives in Size)', () => {
		const { container } = renderEdit( {} );
		const styleTab = byRole( container, 'tab' ).find(
			( tab ) => tab.textContent === 'Style'
		);
		click( styleTab );
		const titles = Array.from( container.querySelectorAll( 'section > h2' ) ).map(
			( h ) => h.textContent
		);
		expect( titles ).toEqual( [ 'Size', 'Spacing' ] );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/spacer with edit and save', () => {
		require( './index' );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/spacer' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
