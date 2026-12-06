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
import { render, cleanup, type, byLabel } from '../../editor/test-utils/dom';
import save from './save';
import Edit from './edit';
import { ICONS } from './icons';
import { hasIcon, iconLabel } from './shared';

const blockJson = JSON.parse(
	fs.readFileSync( path.join( __dirname, 'block.json' ), 'utf8' )
);

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

const SVG_ATTRS = {
	'aria-hidden': 'true',
	focusable: 'false',
	viewBox: '0 0 24 24',
	fill: 'none',
	stroke: 'currentColor',
	'stroke-width': '2',
	'stroke-linecap': 'round',
	'stroke-linejoin': 'round',
};

describe( 'block.json', () => {
	it( 'declares slug as a string attribute', () => {
		expect( blockJson.name ).toBe( 'wee/icon' );
		expect( blockJson.apiVersion ).toBe( 3 );
		expect( blockJson.category ).toBe( 'wee-builder' );
		expect( blockJson.attributes.slug ).toEqual( { type: 'string', default: '' } );
	} );
} );

describe( 'icons map', () => {
	it( 'has about two dozen icons with safe, simple markup', () => {
		const slugs = Object.keys( ICONS );
		expect( slugs.length ).toBeGreaterThanOrEqual( 20 );
		for ( const slug of slugs ) {
			expect( slug ).toMatch( /^[a-z]+(-[a-z]+)*$/ );
			const markup = ICONS[ slug ];
			const tags = markup.match( /<[^>]+>/g );
			expect( tags.length ).toBeGreaterThan( 0 );
			for ( const tag of tags ) {
				expect( tag ).toMatch( /^<(path|circle|rect)( [a-z]+="[-0-9a-zA-Z .,]+")+\/>$/ );
			}
		}
	} );

	it( 'ships the Lucide licence text', () => {
		const text = fs.readFileSync( path.join( __dirname, 'LICENSE-lucide.txt' ), 'utf8' );
		expect( text ).toContain( 'ISC License' );
		expect( text ).toContain( 'Lucide' );
		expect( text ).toContain( 'Feather' );
	} );

	it( 'hasIcon only accepts own keys', () => {
		expect( hasIcon( 'check' ) ).toBe( true );
		for ( const bad of [ '', 'nope', 'constructor', '__proto__', 'toString', 'hasOwnProperty', null, undefined, 4, {} ] ) {
			expect( hasIcon( bad ) ).toBe( false );
		}
		expect( iconLabel( 'map-pin' ) ).toBe( 'Map pin' );
	} );
} );

describe( 'save', () => {
	const markup = ( attributes ) => render( save( { attributes } ) ).container;

	it( 'saves the svg inside the span for a known slug', () => {
		const container = markup( { slug: 'check' } );
		const span = container.firstElementChild;
		expect( span.tagName ).toBe( 'SPAN' );
		expect( span.className ).toBe( 'wee-icon' );
		expect( span.children.length ).toBe( 1 );
		const svg = span.firstElementChild;
		expect( svg.tagName.toLowerCase() ).toBe( 'svg' );
		for ( const [ name, value ] of Object.entries( SVG_ATTRS ) ) {
			expect( { name, value: svg.getAttribute( name ) } ).toEqual( { name, value } );
		}
		expect( svg.hasAttribute( 'style' ) ).toBe( false );
		expect( svg.querySelectorAll( 'path' ).length ).toBe( 1 );
		expect( svg.querySelector( 'path' ).getAttribute( 'd' ) ).toBe( 'M20 6 9 17l-5-5' );
	} );

	it( 'saves every icon in the map', () => {
		for ( const slug of Object.keys( ICONS ) ) {
			const svg = markup( { slug } ).querySelector( 'svg' );
			expect( { slug, ok: svg !== null && svg.children.length > 0 } ).toEqual( { slug, ok: true } );
			cleanup();
		}
	} );

	it( 'saves an empty span for an unknown or empty slug', () => {
		for ( const slug of [ '', 'nope', 'constructor', '__proto__', '<script>', null, undefined, 3, {} ] ) {
			expect( markup( { slug } ).innerHTML ).toBe( '<span class="wee-icon"></span>' );
			cleanup();
		}
		expect( markup( {} ).innerHTML ).toBe( '<span class="wee-icon"></span>' );
		cleanup();
		expect( markup( undefined ).innerHTML ).toBe( '<span class="wee-icon"></span>' );
	} );

	it( 'saves no style output', () => {
		const container = markup( {
			slug: 'star',
			weeStyle: { desktop: { color: 'red' } },
		} );
		expect( container.innerHTML ).not.toContain( 'style=' );
		expect( container.firstElementChild.className ).toBe( 'wee-icon' );
	} );
} );

describe( 'edit', () => {
	const renderEdit = ( attributes, setAttributes = jest.fn() ) =>
		render(
			<Edit
				attributes={ { slug: '', weeStyle: {}, weeAdvanced: {}, ...attributes } }
				setAttributes={ setAttributes }
				clientId="abc-123"
			/>
		);

	it( 'previews the chosen icon', () => {
		const { container } = renderEdit( { slug: 'heart' } );
		const span = container.querySelector( 'span.wee-icon.wee-edit-abc-123' );
		expect( span ).not.toBeNull();
		expect( span.querySelector( 'svg' ) ).not.toBeNull();
	} );

	it( 'previews nothing for an unknown slug', () => {
		const { container } = renderEdit( { slug: 'bogus' } );
		expect( container.querySelector( 'svg' ) ).toBeNull();
		expect( byLabel( container, 'Icon' ).value ).toBe( '' );
	} );

	it( 'lists None plus every icon and sets the slug', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		const select = byLabel( container, 'Icon' );
		expect( select.options.length ).toBe( Object.keys( ICONS ).length + 1 );
		expect( select.options[ 0 ].value ).toBe( '' );
		type( select, 'mail' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { slug: 'mail' } );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/icon with edit and save', () => {
		require( './index' );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/icon' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
