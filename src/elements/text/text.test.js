/**
 * @jest-environment jsdom
 */
jest.mock(
	'@wordpress/block-editor',
	() => require( '../../editor/test-utils/wp-block-editor-text' ),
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
import { render, cleanup, byRole, click } from '../../editor/test-utils/dom';
import { typeRich } from '../../editor/test-utils/wp-block-editor-text';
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
		expect( blockJson.name ).toBe( 'wee/text' );
		expect( blockJson.title ).toBe( 'Text' );
		expect( blockJson.category ).toBe( 'wee-builder' );
		expect( blockJson.textdomain ).toBe( 'wee-builder' );
		expect( blockJson.editorScript ).toBe( 'file:./index.js' );
		expect( blockJson.render ).toBeUndefined();
		expect( blockJson.supports ).toEqual( {
			html: false,
			className: false,
			customClassName: false,
			anchor: false,
		} );
	} );

	it( 'stores the content in the saved HTML and declares the shared attributes', () => {
		const attrs = blockJson.attributes;
		expect( attrs.content ).toEqual( { type: 'string', source: 'html', selector: 'p' } );
		expect( attrs.weeStyle ).toEqual( { type: 'object', default: {} } );
		expect( attrs.weeAdvanced ).toEqual( { type: 'object', default: {} } );
	} );
} );

describe( 'save', () => {
	const markup = ( attributes ) => {
		const { container } = render( save( { attributes } ) );
		return container;
	};

	it( 'saves <p class="wee-text">Hello</p>', () => {
		expect( markup( { content: 'Hello' } ).innerHTML ).toBe(
			'<p class="wee-text">Hello</p>'
		);
	} );

	it( 'saves an empty paragraph when there is no content', () => {
		expect( markup( {} ).innerHTML ).toBe( '<p class="wee-text"></p>' );
		cleanup();
		expect( markup( undefined ).innerHTML ).toBe( '<p class="wee-text"></p>' );
	} );

	it( 'keeps inline formatting from the content', () => {
		expect( markup( { content: 'A <em>b</em> <a href="/x">c</a>' } ).innerHTML ).toBe(
			'<p class="wee-text">A <em>b</em> <a href="/x">c</a></p>'
		);
	} );

	it( 'saves no style attribute, id or hashed class', () => {
		const container = markup( {
			content: 'Hello',
			weeStyle: { desktop: { color: 'red' } },
			weeAdvanced: { cssId: 'x', cssClass: 'extra', hideOn: [ 'mobile' ] },
		} );
		const html = container.innerHTML;
		expect( html ).not.toContain( 'style=' );
		expect( html ).not.toMatch( /wee-[0-9a-f]{8}\b/ );
		expect( html ).not.toContain( 'extra' );
		expect( container.firstElementChild.hasAttribute( 'id' ) ).toBe( false );
		expect( container.firstElementChild.className ).toBe( 'wee-text' );
	} );
} );

describe( 'edit', () => {
	const renderEdit = ( attributes, setAttributes = jest.fn() ) =>
		render(
			<Edit
				attributes={ {
					content: 'Hello',
					weeStyle: {},
					weeAdvanced: {},
					...attributes,
				} }
				setAttributes={ setAttributes }
				clientId="abc-123"
			/>
		);

	it( 'renders a paragraph with the element and edit classes', () => {
		const { container } = renderEdit( {} );
		const p = container.querySelector( 'p.wee-text' );
		expect( p ).not.toBeNull();
		expect( p.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
		expect( p.innerHTML ).toBe( 'Hello' );
	} );

	it( 'limits formatting to bold, italic and link', () => {
		const { container } = renderEdit( {} );
		expect(
			JSON.parse(
				container.querySelector( '.wee-text' ).getAttribute( 'data-allowed-formats' )
			)
		).toEqual( [ 'core/bold', 'core/italic', 'core/link' ] );
	} );

	it( 'stores typed content with setAttributes', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		typeRich( container.querySelector( '.wee-text' ), 'Changed' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { content: 'Changed' } );
	} );

	it( 'renders EditorStyle with the css from compileStyle', () => {
		const weeStyle = { desktop: { color: 'red' }, tablet: { padding: { top: '4px' } } };
		const { container } = renderEdit( { weeStyle } );
		const expected = compileStyle( '.wee-edit-abc-123', weeStyle );
		expect( expected ).toContain( 'color:red' );
		expect( container.querySelector( 'style' ).textContent ).toContain( expected );
	} );

	it( 'marks but does not hide the block on a device it is hidden on', () => {
		useDevice.mockReturnValue( 'tablet' );
		const { container } = renderEdit( { weeAdvanced: { hideOn: [ 'tablet' ] } } );
		expect(
			container
				.querySelector( '.wee-text' )
				.classList.contains( 'wee-is-hidden-on-current-device' )
		).toBe( true );
		expect( container.querySelector( 'style' ).textContent ).not.toContain(
			'display:none'
		);
	} );

	it( 'offers the typography, color and spacing style groups only', () => {
		const { container } = renderEdit( {} );
		click( byRole( container, 'tab' ).find( ( t ) => t.textContent === 'Style' ) );
		const titles = Array.from( container.querySelectorAll( 'section > h2' ) ).map(
			( h ) => h.textContent
		);
		expect( titles ).toEqual( [ 'Typography', 'Color', 'Spacing' ] );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/text with edit and save', () => {
		require( './index' );
		expect( registerBlockType ).toHaveBeenCalledTimes( 1 );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/text' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
