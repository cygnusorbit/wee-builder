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
import { render, cleanup, type, byLabel } from '../../editor/test-utils/dom';
import save from './save';
import Edit from './edit';
import variations from './variations';
import { TAGS, WIDTHS } from './shared';

const blockJson = JSON.parse(
	fs.readFileSync( path.join( __dirname, 'block.json' ), 'utf8' )
);

const variation = ( name ) => variations.find( ( v ) => v.name === name );

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'block.json', () => {
	it( 'is valid and has the required keys', () => {
		expect( blockJson.apiVersion ).toBe( 3 );
		expect( blockJson.name ).toBe( 'wee/container' );
		expect( blockJson.title ).toBe( 'Container' );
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

	it( 'declares tag, contentWidth and the shared attributes', () => {
		const attrs = blockJson.attributes;
		expect( attrs.tag ).toEqual( {
			type: 'string',
			enum: [ 'div', 'section', 'header', 'footer', 'main', 'article', 'aside' ],
			default: 'div',
		} );
		expect( attrs.contentWidth ).toEqual( {
			type: 'string',
			enum: [ 'boxed', 'full' ],
			default: 'boxed',
		} );
		expect( attrs.weeStyle ).toEqual( { type: 'object', default: {} } );
		expect( attrs.weeAdvanced ).toEqual( { type: 'object', default: {} } );
	} );

	it( 'keeps shared.js in step with the enums', () => {
		expect( TAGS ).toEqual( blockJson.attributes.tag.enum );
		expect( WIDTHS ).toEqual( blockJson.attributes.contentWidth.enum );
	} );
} );

describe( 'save', () => {
	const markup = ( attributes ) => {
		const { container } = render( save( { attributes } ) );
		return container;
	};

	it( 'renders a <section> for tag section', () => {
		expect( markup( { tag: 'section' } ).firstElementChild.tagName ).toBe(
			'SECTION'
		);
	} );

	it( 'renders every allowed tag', () => {
		for ( const tag of TAGS ) {
			expect(
				markup( { tag } ).firstElementChild.tagName.toLowerCase()
			).toBe( tag );
			cleanup();
		}
	} );

	it( 'falls back to <div> for an unknown tag', () => {
		const container = markup( { tag: 'script' } );
		expect( container.firstElementChild.tagName ).toBe( 'DIV' );
		expect( container.querySelector( 'script' ) ).toBeNull();
	} );

	it( 'falls back to <div> when the tag is missing or not a string', () => {
		expect( markup( {} ).firstElementChild.tagName ).toBe( 'DIV' );
		cleanup();
		expect( markup( { tag: { a: 1 } } ).firstElementChild.tagName ).toBe(
			'DIV'
		);
	} );

	it( 'uses the wee-container classes for the content width', () => {
		expect( markup( { contentWidth: 'full' } ).firstElementChild.className ).toBe(
			'wee-container wee-container--full'
		);
		cleanup();
		expect( markup( {} ).firstElementChild.className ).toBe(
			'wee-container wee-container--boxed'
		);
		cleanup();
		expect(
			markup( { contentWidth: 'weird' } ).firstElementChild.className
		).toBe( 'wee-container wee-container--boxed' );
	} );

	it( 'saves no style attribute, id or hashed class', () => {
		const container = markup( {
			tag: 'div',
			weeStyle: { desktop: { color: 'red' }, mobile: { padding: '4px' } },
			weeAdvanced: { cssId: 'x', cssClass: 'extra', hideOn: [ 'mobile' ] },
		} );
		const html = container.innerHTML;
		expect( html ).not.toContain( 'style=' );
		expect( html ).not.toMatch( /wee-[0-9a-f]{8}\b/ );
		expect( html ).not.toContain( 'extra' );
		expect( container.firstElementChild.hasAttribute( 'id' ) ).toBe( false );
		expect( container.firstElementChild.className ).toBe(
			'wee-container wee-container--boxed'
		);
	} );
} );

describe( 'variations', () => {
	it( 'offers columns-2 and columns-3, not default, in the block and inserter scopes', () => {
		expect( variations.map( ( v ) => v.name ) ).toEqual( [
			'columns-2',
			'columns-3',
		] );
		for ( const v of variations ) {
			expect( v.isDefault ).toBe( false );
			expect( v.scope ).toEqual( [ 'block', 'inserter' ] );
		}
	} );

	it( 'columns-2 holds two wee/container children', () => {
		const v = variation( 'columns-2' );
		expect( v.innerBlocks ).toHaveLength( 2 );
		expect( v.innerBlocks.every( ( b ) => b[ 0 ] === 'wee/container' ) ).toBe(
			true
		);
	} );

	it( 'columns-3 holds three wee/container children', () => {
		const v = variation( 'columns-3' );
		expect( v.innerBlocks ).toHaveLength( 3 );
		expect( v.innerBlocks.every( ( b ) => b[ 0 ] === 'wee/container' ) ).toBe(
			true
		);
	} );

	it( 'rows on desktop with a gap, a column on mobile', () => {
		for ( const v of variations ) {
			const { weeStyle } = v.attributes;
			expect( weeStyle.desktop.flexDirection ).toBe( 'row' );
			expect( weeStyle.desktop.gap ).toBe( '20px' );
			expect( weeStyle.mobile.flexDirection ).toBe( 'column' );
		}
	} );

	it( 'gives equal percentage widths, full width on mobile', () => {
		const widths = { 'columns-2': '50%', 'columns-3': '33.333%' };
		for ( const v of variations ) {
			for ( const [ , attrs ] of v.innerBlocks ) {
				expect( attrs.weeStyle.desktop.width ).toBe( widths[ v.name ] );
				expect( attrs.weeStyle.mobile.width ).toBe( '100%' );
			}
		}
	} );

	it( 'only uses values the style compiler accepts', () => {
		for ( const v of variations ) {
			const parent = compileStyle( '.x', v.attributes.weeStyle );
			expect( parent ).toContain( '.x{gap:20px;display:flex;flex-direction:row}' );
			expect( parent ).toContain(
				'@media (max-width:767px){.x{flex-direction:column}}'
			);
			const [ , child ] = v.innerBlocks[ 0 ];
			const css = compileStyle( '.c', child.weeStyle );
			expect( css ).toContain( '.c{width:' + child.weeStyle.desktop.width + '}' );
			expect( css ).toContain( '@media (max-width:767px){.c{width:100%}}' );
		}
	} );

	it( 'only uses attributes (and enum values) declared in block.json', () => {
		const declared = blockJson.attributes;
		const check = ( attrs ) => {
			for ( const [ key, value ] of Object.entries( attrs ) ) {
				expect( Object.keys( declared ) ).toContain( key );
				if ( declared[ key ].enum ) {
					expect( declared[ key ].enum ).toContain( value );
				}
			}
		};
		for ( const v of variations ) {
			check( v.attributes );
			for ( const [ name, attrs ] of v.innerBlocks ) {
				expect( name ).toBe( blockJson.name );
				check( attrs );
			}
		}
	} );
} );

describe( 'edit', () => {
	const weeStyle = {
		desktop: { padding: { top: '8px' }, flexDirection: 'row' },
		mobile: { padding: { top: '2px' } },
	};

	const renderEdit = ( attributes, setAttributes = jest.fn() ) =>
		render(
			<Edit
				attributes={ {
					tag: 'div',
					contentWidth: 'boxed',
					weeStyle: {},
					weeAdvanced: {},
					...attributes,
				} }
				setAttributes={ setAttributes }
				clientId="abc-123"
			/>
		);

	it( 'renders the chosen tag with the container classes and edit class', () => {
		const { container } = renderEdit( { tag: 'section' } );
		const root = container.querySelector( 'section' );
		expect( root ).not.toBeNull();
		expect( root.classList.contains( 'wee-container' ) ).toBe( true );
		expect( root.classList.contains( 'wee-container--boxed' ) ).toBe( true );
		expect( root.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
	} );

	it( 'renders EditorStyle with the css from compileStyle', () => {
		const { container } = renderEdit( { weeStyle } );
		const expected = compileStyle( '.wee-edit-abc-123', weeStyle );
		expect( expected ).toContain( 'padding-top:8px' );
		const style = container.querySelector( 'style' );
		expect( style ).not.toBeNull();
		expect( style.textContent ).toContain( expected );
	} );

	it( 'does not hide the block in the editor, only marks it', () => {
		useDevice.mockReturnValue( 'mobile' );
		const { container } = renderEdit( { weeAdvanced: { hideOn: [ 'mobile' ] } } );
		const root = container.querySelector( '.wee-container' );
		expect( root.classList.contains( 'wee-is-hidden-on-current-device' ) ).toBe(
			true
		);
		expect( container.querySelector( 'style' ).textContent ).not.toContain(
			'display:none'
		);
	} );

	it( 'does not mark the block on a device it is not hidden on', () => {
		useDevice.mockReturnValue( 'desktop' );
		const { container } = renderEdit( { weeAdvanced: { hideOn: [ 'mobile' ] } } );
		expect(
			container
				.querySelector( '.wee-container' )
				.classList.contains( 'wee-is-hidden-on-current-device' )
		).toBe( false );
	} );

	it( 'uses a horizontal orientation for a row direction', () => {
		const { container } = renderEdit( { weeStyle } );
		expect(
			container.querySelector( '[data-orientation]' ).getAttribute(
				'data-orientation'
			)
		).toBe( 'horizontal' );
	} );

	it( 'uses a vertical orientation by default', () => {
		const { container } = renderEdit( {} );
		expect(
			container.querySelector( '[data-orientation]' ).getAttribute(
				'data-orientation'
			)
		).toBe( 'vertical' );
	} );

	it( 'changes the tag and content width from the Content tab', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		type( byLabel( container, 'HTML tag' ), 'article' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { tag: 'article' } );
		type( byLabel( container, 'Content width' ), 'full' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { contentWidth: 'full' } );
	} );

	it( 'offers only the allowed tags', () => {
		const { container } = renderEdit( {} );
		const select = byLabel( container, 'HTML tag' );
		expect( Array.from( select.options ).map( ( o ) => o.value ) ).toEqual(
			TAGS
		);
	} );
} );

describe( 'index', () => {
	it( 'registers wee/container with edit, save and variations', () => {
		require( './index' );
		expect( registerBlockType ).toHaveBeenCalledTimes( 1 );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/container' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
		expect( settings.variations.map( ( v ) => v.name ) ).toEqual( [
			'columns-2',
			'columns-3',
		] );
	} );
} );

describe( 'source follows the slide-toggle rule', () => {
	it( 'never uses CheckboxControl', () => {
		const files = fs
			.readdirSync( __dirname )
			.filter( ( f ) => f.endsWith( '.js' ) && ! f.endsWith( '.test.js' ) );
		expect( files.length ).toBeGreaterThanOrEqual( 5 );
		for ( const f of files ) {
			const source = fs.readFileSync( path.join( __dirname, f ), 'utf8' );
			expect( source.includes( 'CheckboxControl' ) ).toBe( false );
		}
	} );
} );
