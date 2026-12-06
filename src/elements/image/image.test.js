/**
 * @jest-environment jsdom
 */
jest.mock(
	'@wordpress/block-editor',
	() => require( '../../editor/test-utils/wp-block-editor-media' ),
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
import { render, cleanup, click, type, byLabel, byRole } from '../../editor/test-utils/dom';
import { pickedMedia } from '../../editor/test-utils/wp-block-editor-media';
import save from './save';
import Edit from './edit';
import { imageSrc, imageAlt } from './shared';

const blockJson = JSON.parse(
	fs.readFileSync( path.join( __dirname, 'block.json' ), 'utf8' )
);

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'block.json', () => {
	it( 'reads url and alt from the saved img', () => {
		expect( blockJson.name ).toBe( 'wee/image' );
		expect( blockJson.apiVersion ).toBe( 3 );
		expect( blockJson.category ).toBe( 'wee-builder' );
		expect( blockJson.attributes.id ).toEqual( { type: 'number' } );
		expect( blockJson.attributes.url ).toEqual( {
			type: 'string',
			source: 'attribute',
			selector: 'img',
			attribute: 'src',
		} );
		expect( blockJson.attributes.alt ).toEqual( {
			type: 'string',
			source: 'attribute',
			selector: 'img',
			attribute: 'alt',
			default: '',
		} );
	} );
} );

// DOM serialisation may order attributes differently from the saved string
// (React sets src last), so compare the attribute set, not the string.
const attrsOf = ( container ) =>
	Object.fromEntries(
		Array.from( container.firstElementChild.attributes )
			.map( ( a ) => [ a.name, a.value ] )
			.sort( ( a, b ) => ( a[ 0 ] < b[ 0 ] ? -1 : 1 ) )
	);

describe( 'save', () => {
	const markup = ( attributes ) => render( save( { attributes } ) ).container;

	it( 'saves <img class="wee-image" src alt/>', () => {
		const container = markup( { url: 'https://example.com/a.jpg', alt: 'A cat' } );
		expect( container.childElementCount ).toBe( 1 );
		expect( attrsOf( container ) ).toEqual( {
			alt: 'A cat',
			class: 'wee-image',
			src: 'https://example.com/a.jpg',
		} );
	} );

	it( 'always writes the alt attribute, empty when missing', () => {
		const container = markup( { url: '/a.jpg' } );
		const img = container.querySelector( 'img' );
		expect( img.hasAttribute( 'alt' ) ).toBe( true );
		expect( img.getAttribute( 'alt' ) ).toBe( '' );
		cleanup();
		expect( markup( { url: '/a.jpg', alt: null } ).querySelector( 'img' ).getAttribute( 'alt' ) ).toBe( '' );
		cleanup();
		expect( markup( { url: '/a.jpg', alt: 5 } ).querySelector( 'img' ).getAttribute( 'alt' ) ).toBe( '' );
	} );

	it( 'accepts relative URLs', () => {
		expect(
			attrsOf( markup( { url: '/wp-content/uploads/a.png', alt: '' } ) )
		).toEqual( {
			alt: '',
			class: 'wee-image',
			src: '/wp-content/uploads/a.png',
		} );
	} );

	it( 'emits no src for an unsafe URL but still the alt', () => {
		const bad = [
			'javascript:alert(1)',
			'  JaVaScRiPt:alert(1)',
			'java\tscript:alert(1)',
			'&#106;avascript:alert(1)',
			'%6Aavascript:alert(1)',
			'data:text/html;base64,PHNjcmlwdD4=',
			'vbscript:x',
			'mailto:a@b.c',
			'tel:123',
		];
		for ( const url of bad ) {
			const img = markup( { url, alt: 'x' } ).querySelector( 'img' );
			expect( { url, src: img.hasAttribute( 'src' ) } ).toEqual( { url, src: false } );
			expect( img.getAttribute( 'alt' ) ).toBe( 'x' );
			cleanup();
		}
	} );

	it( 'emits no src for missing or non-string URLs', () => {
		for ( const url of [ undefined, null, '', '   ', 5, {}, [] ] ) {
			expect( markup( { url } ).querySelector( 'img' ).hasAttribute( 'src' ) ).toBe( false );
			cleanup();
		}
		expect( markup( undefined ).innerHTML ).toBe( '<img class="wee-image" alt="">' );
	} );

	it( 'saves no style output', () => {
		const container = markup( {
			url: '/a.jpg',
			weeStyle: { desktop: { width: '50%' } },
			weeAdvanced: { cssId: 'x' },
		} );
		expect( attrsOf( container ) ).toEqual( {
			alt: '',
			class: 'wee-image',
			src: '/a.jpg',
		} );
	} );
} );

describe( 'shared helpers', () => {
	it( 'imageSrc and imageAlt validate their input', () => {
		expect( imageSrc( ' https://a.test/x.png ' ) ).toBe( 'https://a.test/x.png' );
		expect( imageSrc( 'javascript:1' ) ).toBe( '' );
		expect( imageSrc( 3 ) ).toBe( '' );
		expect( imageAlt( 'a' ) ).toBe( 'a' );
		expect( imageAlt( undefined ) ).toBe( '' );
	} );
} );

describe( 'edit', () => {
	const renderEdit = ( attributes, setAttributes = jest.fn() ) =>
		render(
			<Edit
				attributes={ { alt: '', weeStyle: {}, weeAdvanced: {}, ...attributes } }
				setAttributes={ setAttributes }
				clientId="abc-123"
			/>
		);

	it( 'shows a media placeholder when there is no image', () => {
		const { container } = renderEdit( {} );
		expect( container.querySelector( 'img' ) ).toBeNull();
		expect( container.querySelector( '[data-testid="media-placeholder"]' ) ).not.toBeNull();
		expect( container.querySelector( '.wee-image.wee-edit-abc-123' ) ).not.toBeNull();
	} );

	it( 'stores the picked media', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		const pick = Array.from( container.querySelectorAll( 'button' ) ).find(
			( b ) => b.textContent === 'Select image'
		);
		click( pick );
		expect( setAttributes ).toHaveBeenLastCalledWith( {
			id: pickedMedia.id,
			url: pickedMedia.url,
			alt: pickedMedia.alt,
		} );
	} );

	it( 'keeps existing alt text when new media is picked', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( { url: '/a.jpg', alt: 'Mine' }, setAttributes );
		const replace = Array.from( container.querySelectorAll( 'button' ) ).find(
			( b ) => b.textContent === 'Replace image'
		);
		click( replace );
		expect( setAttributes.mock.calls[ 0 ][ 0 ].alt ).toBe( 'Mine' );
	} );

	it( 'renders the image with alt text', () => {
		const { container } = renderEdit( { url: 'https://example.com/a.jpg', alt: 'A cat' } );
		const img = container.querySelector( 'img.wee-image' );
		expect( img.getAttribute( 'src' ) ).toBe( 'https://example.com/a.jpg' );
		expect( img.getAttribute( 'alt' ) ).toBe( 'A cat' );
		expect( img.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
	} );

	it( 'does not render an unsafe URL; shows the placeholder instead', () => {
		const { container } = renderEdit( { url: 'javascript:alert(1)' } );
		expect( container.querySelector( 'img' ) ).toBeNull();
		expect( container.querySelector( '[data-testid="media-placeholder"]' ) ).not.toBeNull();
	} );

	it( 'edits alt text from the Content tab', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( { url: '/a.jpg' }, setAttributes );
		type( byLabel( container, 'Alt text' ), 'New alt' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { alt: 'New alt' } );
	} );

	it( 'removes the image', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( { url: '/a.jpg', alt: 'x' }, setAttributes );
		const remove = Array.from( container.querySelectorAll( 'button' ) ).find(
			( b ) => b.textContent === 'Remove image'
		);
		click( remove );
		expect( setAttributes ).toHaveBeenLastCalledWith( {
			id: undefined,
			url: undefined,
			alt: '',
		} );
	} );

	it( 'offers the Size, Spacing and Border style groups', () => {
		const { container } = renderEdit( {} );
		click( byRole( container, 'tab' ).find( ( t ) => t.textContent === 'Style' ) );
		expect(
			Array.from( container.querySelectorAll( 'section > h2' ) ).map( ( h ) => h.textContent )
		).toEqual( [ 'Size', 'Spacing', 'Border' ] );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/image with edit and save', () => {
		require( './index' );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/image' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
