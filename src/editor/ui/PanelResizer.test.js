import { createElement } from '@wordpress/element';
import { act } from 'react';
import { PanelResizer, clampWidth, maxWidth, PANEL_DEFAULT, PANEL_MIN } from './PanelResizer';
import { renderPlain, click, key } from '../test-utils/editor-render';

const mount = ( props = {} ) => {
	const onToggle = props.onToggle || jest.fn();
	const r = renderPlain(
		createElement( 'div', { className: 'wee-editor' }, createElement( PanelResizer, { collapsed: !! props.collapsed, onToggle } ) )
	);
	return {
		r,
		onToggle,
		editor: r.container.querySelector( '.wee-editor' ),
		sep: r.container.querySelector( '[role="separator"]' ),
		toggle: r.container.querySelector( '.wee-panel-toggle' ),
	};
};
const pointer = ( el, type, clientX ) =>
	act( () => {
		el.dispatchEvent( new MouseEvent( type, { bubbles: true, cancelable: true, clientX, button: 0 } ) );
	} );

describe( 'PanelResizer', () => {
	beforeEach( () => {
		window.localStorage.clear();
		window.innerWidth = 1400;
	} );

	it( 'clamps widths and keeps room for the canvas', () => {
		expect( clampWidth( 10 ) ).toBe( PANEL_MIN );
		expect( clampWidth( 5000 ) ).toBe( 600 );
		expect( clampWidth( 'x' ) ).toBe( PANEL_DEFAULT );
		expect( maxWidth( 700 ) ).toBe( 380 );
		expect( maxWidth( 300 ) ).toBe( PANEL_DEFAULT );
	} );

	it( 'starts at 300px and exposes a vertical separator', () => {
		const m = mount();
		expect( m.sep.getAttribute( 'aria-orientation' ) ).toBe( 'vertical' );
		expect( m.sep.getAttribute( 'aria-valuenow' ) ).toBe( '300' );
		expect( m.editor.style.getPropertyValue( '--wee-panel-w' ) ).toBe( '300px' );
		m.r.unmount();
	} );

	it( 'restores the saved width', () => {
		window.localStorage.setItem( 'wee-builder-panel-width', '420' );
		const m = mount();
		expect( m.editor.style.getPropertyValue( '--wee-panel-w' ) ).toBe( '420px' );
		m.r.unmount();
	} );

	it( 'resizes and saves with the keyboard, Home resets', () => {
		const m = mount();
		key( m.sep, 'keydown', 'ArrowRight' );
		expect( m.editor.style.getPropertyValue( '--wee-panel-w' ) ).toBe( '316px' );
		expect( window.localStorage.getItem( 'wee-builder-panel-width' ) ).toBe( '316' );
		key( m.sep, 'keydown', 'ArrowLeft' );
		key( m.sep, 'keydown', 'ArrowLeft' );
		expect( m.sep.getAttribute( 'aria-valuenow' ) ).toBe( '284' );
		key( m.sep, 'keydown', 'Home' );
		expect( m.sep.getAttribute( 'aria-valuenow' ) ).toBe( '300' );
		m.r.unmount();
	} );

	it( 'drags the edge, flags the editor while dragging, then saves', () => {
		const m = mount();
		pointer( m.sep, 'pointerdown', 300 );
		expect( m.editor.hasAttribute( 'data-panel-resizing' ) ).toBe( true );
		pointer( m.sep, 'pointermove', 450 );
		expect( m.editor.style.getPropertyValue( '--wee-panel-w' ) ).toBe( '450px' );
		pointer( m.sep, 'pointermove', 50 );
		expect( m.editor.style.getPropertyValue( '--wee-panel-w' ) ).toBe( '260px' );
		pointer( m.sep, 'pointerup', 50 );
		expect( m.editor.hasAttribute( 'data-panel-resizing' ) ).toBe( false );
		expect( window.localStorage.getItem( 'wee-builder-panel-width' ) ).toBe( '260' );
		m.r.unmount();
	} );

	it( 'double-click resets to the default', () => {
		window.localStorage.setItem( 'wee-builder-panel-width', '500' );
		const m = mount();
		act( () => {
			m.sep.dispatchEvent( new MouseEvent( 'dblclick', { bubbles: true } ) );
		} );
		expect( m.sep.getAttribute( 'aria-valuenow' ) ).toBe( '300' );
		m.r.unmount();
	} );

	it( 'does not start a drag while collapsed', () => {
		const m = mount( { collapsed: true } );
		pointer( m.sep, 'pointerdown', 300 );
		expect( m.editor.hasAttribute( 'data-panel-resizing' ) ).toBe( false );
		m.r.unmount();
	} );

	it( 'the tab is a real button that toggles and labels itself', () => {
		const m = mount();
		expect( m.toggle.tagName ).toBe( 'BUTTON' );
		expect( m.toggle.getAttribute( 'aria-label' ) ).toBe( 'Hide panel' );
		expect( m.toggle.getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		click( m.toggle );
		expect( m.onToggle ).toHaveBeenCalledTimes( 1 );
		m.r.unmount();
		const c = mount( { collapsed: true } );
		expect( c.toggle.getAttribute( 'aria-label' ) ).toBe( 'Show panel' );
		expect( c.toggle.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		c.r.unmount();
	} );
} );
