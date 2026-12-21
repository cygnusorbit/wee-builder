import { createElement } from '@wordpress/element';
import { ElementsPanel, readCollapsed } from './ElementsPanel';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, click, change } from '../test-utils/editor-render';

const KEY = 'wee-builder-elements-collapsed';
const toggleFor = ( c, label ) =>
	Array.from( c.querySelectorAll( '.wee-elements__toggle' ) ).find( ( b ) => b.textContent === label );
const bodyOf = ( c, btn ) => c.querySelector( '#' + btn.getAttribute( 'aria-controls' ) );

describe( 'Elements panel collapsible groups', () => {
	beforeEach( () => window.localStorage.clear() );
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'every group header is a button that starts open', () => {
		const r = renderEditor( createElement( ElementsPanel ), { tree: sampleTree() } );
		const toggles = Array.from( r.container.querySelectorAll( '.wee-elements__section h2 .wee-elements__toggle' ) );
		expect( toggles.map( ( b ) => b.textContent ) ).toEqual( [ 'Layout', 'Basic', 'Media', 'WordPress' ] ); // wee-patch-890
		toggles.forEach( ( b ) => {
			expect( b.tagName ).toBe( 'BUTTON' );
			expect( b.getAttribute( 'aria-expanded' ) ).toBe( 'true' );
			expect( bodyOf( r.container, b ).hidden ).toBe( false );
		} );
		r.unmount();
	} );

	it( 'collapses and reopens a group, and remembers it', () => {
		const r = renderEditor( createElement( ElementsPanel ), { tree: sampleTree() } );
		const basic = toggleFor( r.container, 'Basic' );
		click( basic );
		expect( basic.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		expect( bodyOf( r.container, basic ).hidden ).toBe( true );
		expect( JSON.parse( window.localStorage.getItem( KEY ) ) ).toEqual( [ 'basic' ] );
		expect( toggleFor( r.container, 'Media' ).getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		click( basic );
		expect( bodyOf( r.container, basic ).hidden ).toBe( false );
		expect( JSON.parse( window.localStorage.getItem( KEY ) ) ).toEqual( [] );
		r.unmount();
	} );

	it( 'the Layout section holds the column presets and the layout elements, and collapses as one', () => { // wee-patch-885
		const r = renderEditor( createElement( ElementsPanel ), { tree: sampleTree() } );
		expect( toggleFor( r.container, 'Layouts' ) ).toBeUndefined();
		const layout = toggleFor( r.container, 'Layout' );
		const body = bodyOf( r.container, layout );
		expect( body.querySelectorAll( '.wee-preset' ).length ).toBeGreaterThan( 0 );
		expect( body.querySelectorAll( '.wee-element-tile' ).length ).toBeGreaterThan( 0 );
		expect( r.container.querySelector( '.wee-elements__section' ).contains( layout ) ).toBe( true );
		click( layout );
		expect( body.hidden ).toBe( true );
		r.unmount();
	} );

	it( 'restores collapsed groups on mount', () => {
		window.localStorage.setItem( KEY, JSON.stringify( [ 'media' ] ) );
		const r = renderEditor( createElement( ElementsPanel ), { tree: sampleTree() } );
		const media = toggleFor( r.container, 'Media' );
		expect( media.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		expect( bodyOf( r.container, media ).hidden ).toBe( true );
		r.unmount();
	} );

	it( 'searching shows matches even in a collapsed group and locks the toggles', () => {
		window.localStorage.setItem( KEY, JSON.stringify( [ 'media' ] ) );
		const r = renderEditor( createElement( ElementsPanel ), { tree: sampleTree() } );
		change( r.container.querySelector( 'input[type="search"]' ), 'ima' );
		const media = toggleFor( r.container, 'Media' );
		expect( media.disabled ).toBe( true );
		expect( media.getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		expect( bodyOf( r.container, media ).hidden ).toBe( false );
		change( r.container.querySelector( 'input[type="search"]' ), '' );
		expect( toggleFor( r.container, 'Media' ).getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		r.unmount();
	} );

	it( 'ignores corrupt saved state', () => {
		window.localStorage.setItem( KEY, '{nope' );
		expect( readCollapsed() ).toEqual( [] );
		window.localStorage.setItem( KEY, '"x"' );
		expect( readCollapsed() ).toEqual( [] );
	} );
} );
