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
import {
	render,
	cleanup,
	type,
	click,
	byLabel,
	byRole,
} from '../../editor/test-utils/dom';
import { typeRich } from '../../editor/test-utils/wp-block-editor-text';
import save from './save';
import Edit from './edit';
import { linkProps, safeRel, safeTarget } from './shared';

const blockJson = JSON.parse(
	fs.readFileSync( path.join( __dirname, 'block.json' ), 'utf8' )
);

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'block.json', () => {
	it( 'is valid and has the required keys', () => {
		expect( blockJson.apiVersion ).toBe( 3 );
		expect( blockJson.name ).toBe( 'wee/button' );
		expect( blockJson.title ).toBe( 'Button' );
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

	it( 'reads content, url, target and rel back from the saved <a>', () => {
		const attrs = blockJson.attributes;
		expect( attrs.content ).toEqual( { type: 'string', source: 'html', selector: 'a' } );
		for ( const name of [ 'url', 'target', 'rel' ] ) {
			expect( attrs[ name ].source ).toBe( 'attribute' );
			expect( attrs[ name ].selector ).toBe( 'a' );
		}
		expect( attrs.url.attribute ).toBe( 'href' );
		expect( attrs.target.attribute ).toBe( 'target' );
		expect( attrs.rel.attribute ).toBe( 'rel' );
		expect( attrs.weeStyle ).toEqual( { type: 'object', default: {} } );
		expect( attrs.weeAdvanced ).toEqual( { type: 'object', default: {} } );
	} );
} );

describe( 'save', () => {
	const markup = ( attributes ) => {
		const { container } = render( save( { attributes } ) );
		return container;
	};
	const anchor = ( attributes ) => markup( attributes ).firstElementChild;

	it( 'saves a single <a class="wee-button"> with the href', () => {
		const container = markup( { content: 'Go', url: 'https://example.com/a?b=1' } );
		expect( container.children ).toHaveLength( 1 );
		expect( container.innerHTML ).toBe(
			'<a class="wee-button" href="https://example.com/a?b=1">Go</a>'
		);
	} );

	it( 'target _blank forces rel to contain noopener and noreferrer', () => {
		const a = anchor( { content: 'Go', url: '/x', target: '_blank' } );
		expect( a.getAttribute( 'target' ) ).toBe( '_blank' );
		const rel = a.getAttribute( 'rel' ).split( ' ' );
		expect( rel ).toContain( 'noopener' );
		expect( rel ).toContain( 'noreferrer' );
	} );

	it( 'target _blank without a url still carries rel noopener', () => {
		const a = anchor( { content: 'Go', target: '_blank' } );
		expect( a.getAttribute( 'rel' ) ).toContain( 'noopener' );
	} );

	it( 'keeps the user rel tokens and does not duplicate noopener', () => {
		const a = anchor( {
			url: '/x',
			target: '_blank',
			rel: 'nofollow noopener  sponsored',
		} );
		expect( a.getAttribute( 'rel' ) ).toBe( 'nofollow noopener sponsored noreferrer' );
	} );

	it( 'does not add noopener when there is no target', () => {
		expect( anchor( { url: '/x' } ).hasAttribute( 'rel' ) ).toBe( false );
		expect( anchor( { url: '/x', rel: 'nofollow' } ).getAttribute( 'rel' ) ).toBe(
			'nofollow'
		);
	} );

	it( 'ignores any target other than _blank', () => {
		const a = anchor( { url: '/x', target: '_top' } );
		expect( a.hasAttribute( 'target' ) ).toBe( false );
		expect( a.hasAttribute( 'rel' ) ).toBe( false );
	} );

	it( 'drops rel tokens that are not plain words', () => {
		const a = anchor( { url: '/x', rel: 'nofollow onclick="x" <b>' } );
		expect( a.getAttribute( 'rel' ) ).toBe( 'nofollow' );
		expect( a.hasAttribute( 'onclick' ) ).toBe( false );
	} );

	it( 'javascript:alert(1) saves no href', () => {
		const container = markup( { content: 'Go', url: 'javascript:alert(1)' } );
		expect( container.firstElementChild.hasAttribute( 'href' ) ).toBe( false );
		expect( container.innerHTML ).not.toContain( 'href' );
		expect( container.innerHTML ).not.toContain( 'javascript' );
		expect( container.innerHTML ).toBe( '<a class="wee-button">Go</a>' );
	} );

	it( 'saves no href for data:, vbscript: and obfuscated scripts', () => {
		const bad = [
			'data:text/html,<script>alert(1)</script>',
			'vbscript:msgbox(1)',
			'  JaVaScRiPt:alert(1)',
			'java\tscript:alert(1)',
			'java&#x09;script:alert(1)',
			'&#106;avascript:alert(1)',
			'javascript&colon;alert(1)',
			'%6Aavascript:alert(1)',
			'javascript%3Aalert(1)',
		];
		for ( const url of bad ) {
			const container = markup( { content: 'Go', url } );
			expect( { url, href: container.innerHTML.includes( 'href' ) } ).toEqual( {
				url,
				href: false,
			} );
			cleanup();
		}
	} );

	it( 'saves no href when the url is missing, empty or not a string', () => {
		for ( const url of [ undefined, null, '', '   ', 5, {}, [] ] ) {
			expect( anchor( { content: 'Go', url } ).hasAttribute( 'href' ) ).toBe( false );
			cleanup();
		}
	} );

	it( 'saves allowed links unchanged', () => {
		for ( const url of [
			'http://example.com',
			'mailto:me@example.com',
			'tel:+123456',
			'/about',
			'#top',
			'?page=2',
			'./a',
			'../a',
			'contact',
		] ) {
			expect( anchor( { content: 'Go', url } ).getAttribute( 'href' ) ).toBe( url );
			cleanup();
		}
	} );

	it( 'saves no formatting inside the label and no style, id or hashed class', () => {
		const container = markup( {
			content: 'Go',
			url: '/x',
			weeStyle: { desktop: { color: 'red' } },
			weeAdvanced: { cssId: 'x', cssClass: 'extra', hideOn: [ 'mobile' ] },
		} );
		const html = container.innerHTML;
		expect( html ).not.toContain( 'style=' );
		expect( html ).not.toMatch( /wee-[0-9a-f]{8}\b/ );
		expect( html ).not.toContain( 'extra' );
		expect( container.firstElementChild.hasAttribute( 'id' ) ).toBe( false );
		expect( container.firstElementChild.className ).toBe( 'wee-button' );
	} );

	it( 'saves a link with no content as an empty anchor', () => {
		expect( markup( { url: '/x' } ).innerHTML ).toBe(
			'<a class="wee-button" href="/x"></a>'
		);
	} );
} );

describe( 'shared helpers', () => {
	it( 'safeTarget only accepts _blank', () => {
		expect( safeTarget( '_blank' ) ).toBe( '_blank' );
		for ( const t of [ '_self', '_top', '', null, undefined, 1 ] ) {
			expect( safeTarget( t ) ).toBeUndefined();
		}
	} );

	it( 'safeRel normalises tokens', () => {
		expect( safeRel( 'NoFollow  nofollow', undefined ) ).toBe( 'nofollow' );
		expect( safeRel( undefined, undefined ) ).toBeUndefined();
		expect( safeRel( 5, '_blank' ) ).toBe( 'noopener noreferrer' );
	} );

	it( 'linkProps handles missing attributes', () => {
		expect( linkProps( undefined ) ).toEqual( {
			href: undefined,
			target: undefined,
			rel: undefined,
		} );
	} );
} );

describe( 'edit', () => {
	const renderEdit = ( attributes, setAttributes = jest.fn() ) =>
		render(
			<Edit
				attributes={ {
					content: 'Go',
					url: '',
					weeStyle: {},
					weeAdvanced: {},
					...attributes,
				} }
				setAttributes={ setAttributes }
				clientId="abc-123"
			/>
		);

	it( 'renders an anchor with the element and edit classes and no href', () => {
		const { container } = renderEdit( { url: 'https://example.com' } );
		const a = container.querySelector( 'a.wee-button' );
		expect( a ).not.toBeNull();
		expect( a.classList.contains( 'wee-edit-abc-123' ) ).toBe( true );
		expect( a.hasAttribute( 'href' ) ).toBe( false );
		expect( a.innerHTML ).toBe( 'Go' );
	} );

	it( 'allows no formatting in the label', () => {
		const { container } = renderEdit( {} );
		expect(
			JSON.parse(
				container.querySelector( '.wee-button' ).getAttribute( 'data-allowed-formats' )
			)
		).toEqual( [] );
	} );

	it( 'stores typed content with setAttributes', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		typeRich( container.querySelector( '.wee-button' ), 'Buy' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { content: 'Buy' } );
	} );

	it( 'edits the URL and rel from the Content tab', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		type( byLabel( container, 'Button URL' ), '/contact' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { url: '/contact' } );
		type( byLabel( container, 'Link rel' ), 'nofollow' );
		expect( setAttributes ).toHaveBeenLastCalledWith( { rel: 'nofollow' } );
	} );

	it( 'uses a slide toggle for Open in new tab', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit( {}, setAttributes );
		const toggle = byLabel( container, 'Open in new tab' );
		expect( toggle.getAttribute( 'role' ) ).toBe( 'switch' );
		expect( toggle.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		click( toggle );
		expect( setAttributes ).toHaveBeenLastCalledWith( {
			target: '_blank',
			rel: 'noopener noreferrer',
		} );
	} );

	it( 'shows the toggle on and turns it off', () => {
		const setAttributes = jest.fn();
		const { container } = renderEdit(
			{ target: '_blank', rel: 'noopener noreferrer' },
			setAttributes
		);
		const toggle = byLabel( container, 'Open in new tab' );
		expect( toggle.getAttribute( 'aria-checked' ) ).toBe( 'true' );
		click( toggle );
		const last = setAttributes.mock.calls[ setAttributes.mock.calls.length - 1 ][ 0 ];
		expect( last.target ).toBeUndefined();
	} );

	it( 'warns when the URL kind is not allowed', () => {
		const { container } = renderEdit( { url: 'javascript:alert(1)' } );
		expect( container.querySelector( 'small' ).textContent ).toContain( 'not allowed' );
		cleanup();
		expect( renderEdit( { url: '/ok' } ).container.querySelector( 'small' ) ).toBeNull();
	} );

	it( 'renders EditorStyle with the css from compileStyle', () => {
		const weeStyle = { desktop: { backgroundColor: 'blue' }, mobile: { padding: { top: '2px' } } };
		const { container } = renderEdit( { weeStyle } );
		const expected = compileStyle( '.wee-edit-abc-123', weeStyle );
		expect( expected ).toContain( 'background-color:blue' );
		expect( container.querySelector( 'style' ).textContent ).toContain( expected );
	} );

	it( 'marks but does not hide the block on a device it is hidden on', () => {
		useDevice.mockReturnValue( 'mobile' );
		const { container } = renderEdit( { weeAdvanced: { hideOn: [ 'mobile' ] } } );
		expect(
			container
				.querySelector( '.wee-button' )
				.classList.contains( 'wee-is-hidden-on-current-device' )
		).toBe( true );
		expect( container.querySelector( 'style' ).textContent ).not.toContain(
			'display:none'
		);
	} );

	it( 'offers typography, color, spacing, background and border style groups', () => {
		const { container } = renderEdit( {} );
		click( byRole( container, 'tab' ).find( ( t ) => t.textContent === 'Style' ) );
		const titles = Array.from( container.querySelectorAll( 'section > h2' ) ).map(
			( h ) => h.textContent
		);
		expect( titles ).toEqual( [
			'Typography',
			'Color',
			'Spacing',
			'Background',
			'Border',
		] );
	} );
} );

describe( 'index', () => {
	it( 'registers wee/button with edit and save', () => {
		require( './index' );
		expect( registerBlockType ).toHaveBeenCalledTimes( 1 );
		const [ metadata, settings ] = registerBlockType.mock.calls[ 0 ];
		expect( metadata.name ).toBe( 'wee/button' );
		expect( typeof settings.edit ).toBe( 'function' );
		expect( typeof settings.save ).toBe( 'function' );
	} );
} );
