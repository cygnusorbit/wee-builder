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
import { render, cleanup, type, byLabel, byRole, click } from '../../editor/test-utils/dom';
import { typeRich } from '../../editor/test-utils/wp-block-editor-text';
import save from './save';
import Edit from './edit';
import { LEVELS, safeLevel, headingTag } from './shared';

const blockJson = JSON.parse(
	fs.readFileSync( path.join( __dirname, 'block.json' ), 'utf8' )
);

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'block.json', () => {
	it( 'is valid and has the required keys', () => {
		expect( blockJson.apiVersion ).toBe( 3 );
		expect( blockJson.name ).toBe( 'wee/heading' );
		expect( blockJson.title ).toBe( 'Heading' );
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

	it( 'stores the content in the saved HTML and declares level and shared attributes', () => {
		const attrs = blockJson.attributes;
		expect( attrs.content.source ).toBe( 'html' );
		expect( attrs.content.selector ).toBe( 'h1,h2,h3,h4,h5,h6' );
		expect( attrs.level ).toEqual( { type: 'number', default: 2 } );
		expect( attrs.weeStyle ).toEqual( { type: 'object', default: {} } );
		expect( attrs.weeAdvanced ).toEqual( { type: 'object', default: {} } );
	} );

	it( 'keeps LEVELS in step with the default level', () => {
		expect( LEVELS ).toEqual( [ 1, 2, 3, 4, 5, 6 ] );
		expect( LEVELS ).toContain( blockJson.attributes.level.default );
	} );
} );

describe( 'save', () => {
	const markup = ( attributes ) => {
		const { container } = render( save( { attributes } ) );
		return container;
	};

	it( 'level 2 saves <h2 class="wee-heading">Hello</h2>', () => {
		const container = markup( { content: 'Hello', level: 2 } );
		expect( container.innerHTML ).toContain( '>Hello</h2>' );
		expect( container.innerHTML ).toBe( '<h2 class="wee-heading">Hello</h2>' );
	} );

	it( 'saves every level 1 to 6 as the matching tag', () => {
		for ( const level of LEVELS ) {
			const container = markup( { content: 'Hello', level } );
			expect( container.innerHTML ).toBe(
				'<h' + level + ' class="wee-heading">Hello</h' + level + '>'
			);
			cleanup();
		}
	} );

	it( 'clamps an out-of-range level to h2', () => {
		const container = markup( { content: 'Hello', level: 9 } );
		expect( container.innerHTML ).toContain( '>Hello</h2>' );
		expect( container.querySelector( 'h9' ) ).toBeNull();
	} );

	it( 'clamps every odd level value to h2', () => {
		const odd = [ 0, -1, 7, 2.5, NaN, Infinity, '3', '2', null, undefined, {}, [], true ];
		for ( const level of odd ) {
			const container = markup( { content: 'Hello', level } );
			expect( container.firstElementChild.tagName ).toBe( 'H2' );
			cleanup();
		}
	} );

	it( 'uses h2 when the level is missing', () => {
		expect( markup( { content: 'Hello' } ).firstElementChild.tagName ).toBe( 'H2' );
	} );

	it( 'saves an empty heading when there is no content', () => {
		expect( markup( {} ).innerHTML ).toBe( '<h2 class="wee-heading"></h2>' );
		cleanup();
		expect( markup( undefined ).innerHTML ).toBe( '<h2 class="wee-heading"></h2>' );
	} );

	it( 'keeps inline formatting from the content', () => {
		const container = markup( { content: 'Hi <strong>there</strong>', level: 3 } );
		expect( container.innerHTML ).toBe(
			'<h3 class="wee-heading">Hi <strong>there</strong></h3>'
		);
	} );

	it( 'saves no style attribute, id or hashed class', () => {
		const container = markup( {
			content: 'Hello',
			level: 2,
			weeStyle: { desktop: { color: 'red' } },
			weeAdvanced: { cssId: 'x', cssClass: 'extra', hideOn: [ 'mobile' ] },
		} );
		const html = container.innerHTML;
		expect( html ).not.toContain( 'style=' );
		expect( html ).not.toMatch( /wee-[0-9a-f]{8}\b/ );
		expect( html ).not.toContain( 'extra' );
		expect( container.firstElementChild.hasAttribute( 'id' ) ).toBe( false );
		expect( container.firstElementChild.className ).toBe( 'wee-heading' );
	} );
} );

describe( 'shared helpers', () => {
	it( 'safeLevel and headingTag clamp', () => {
		expect( safeLevel( 4 ) ).toBe( 4 );
		expect( safeLevel( 9 ) ).toBe( 2 );
		expect( headingTag( 6 ) ).toBe( 'h6' );
		expect( headingTag( 'x' ) ).toBe( 'h2' );
	} );
} );

describe( 'edit', () => {
	const renderEdit = ( attributes, setAttributes = jest.fn() ) =>
		render(
			<Edit
				attributes={ {
					content: 'Hello',
					level: 2,
					weeStyle: {},
					weeAdvanced: {},
					...attributes,
				} }
				setAttributes={ setAttributes }
				clientId="abc-123"
			/>
		);

	it( 'renders the heading with the element and edit classes', () => {
		const { container } = renderEdit( { level: 4 } );
		const heading = container.querySelector( 'h4' );
		expect( heading ).not.toBeNull();
		expect( heading.classList.contains( 'wee-heading' ) ).toBe( true );
		expect( heading.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
		expect( heading.innerHTML ).toBe( 'Hello' );
	} );

	it( 'clamps an invalid level to h2 in the editor too', () => {
		const { container } = renderEdit( { level: 9 } );
		expect( container.querySelector( 'h2.wee-heading' ) ).not.toBeNull();
		expect( container.querySelector( 'h9' ) ).toBeNull();
	} );

	it( 'limits formatting to bold, italic and link', () => {
		const { container } = renderEdit( {} );
		const heading = container.querySelector( '.wee-heading' );
		expect( JSON.parse( heading.getAttribute( 'data-allowed-formats' ) ) ).toEqual( [
			'core/bold',
			'core/italic',
			'core/link',
		] );
	} );

	it( 'stores typed content with setAttributes', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		typeRich( container.querySelector( '.wee-heading' ), 'Changed' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { content: 'Changed' } );
	} );

	it( 'renders EditorStyle with the css from compileStyle', () => {
		const weeStyle = { desktop: { color: 'red' }, mobile: { fontSize: '12px' } };
		const { container } = renderEdit( { weeStyle } );
		const expected = compileStyle( '.wee-edit-abc-123', weeStyle );
		expect( expected ).toContain( 'color:red' );
		const style = container.querySelector( 'style' );
		expect( style ).not.toBeNull();
		expect( style.textContent ).toContain( expected );
	} );

	it( 'marks but does not hide the block on a device it is hidden on', () => {
		useDevice.mockReturnValue( 'mobile' );
		const { container } = renderEdit( { weeAdvanced: { hideOn: [ 'mobile' ] } } );
		expect(
			container
				.querySelector( '.wee-heading' )
				.classList.contains( 'wee-is-hidden-on-current-device' )
		).toBe( true );
		expect( container.querySelector( 'style' ).textContent ).not.toContain(
			'display:none'
		);
	} );

	it( 'changes the level from the Content tab', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		const select = byLabel( container, 'Heading level' );
		expect( Array.from( select.options ).map( ( o ) => o.value ) ).toEqual( [
			'1',
			'2',
			'3',
			'4',
			'5',
			'6',
		] );
		type( select, '5' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { level: 5 } );
	} );

	it( 'offers the typography, color and spacing style groups only', () => {
		const { container } = renderEdit( {} );
		const styleTab = byRole( container, 'tab' ).find(
			( tab ) => tab.textContent === 'Style'
		);
		click( styleTab );
		const titles = Array.from( container.querySelectorAll( 'section > h2' ) ).map(
			( h ) => h.textContent
		);
		expect( titles ).toEqual( [ 'Typography', 'Color', 'Spacing' ] );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/heading with edit and save', () => {
		require( './index' );
		expect( registerBlockType ).toHaveBeenCalledTimes( 1 );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/heading' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
