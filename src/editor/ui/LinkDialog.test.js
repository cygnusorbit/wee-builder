/**
 * P5 link dialog: own Modal, address checked with richtextHref, "Open in
 * new tab" slide toggle, Remove link for an existing link.
 */
import { createElement } from '@wordpress/element';
import { LinkDialog, checkLink } from './LinkDialog';
import { renderEditor, act, click, change, byText } from '../test-utils/editor-render';

describe( 'LinkDialog', () => {
	afterEach( () => {
		document.body.innerHTML = '';
	} );

	it( 'checkLink accepts what rich text keeps and rejects the rest with a message', () => {
		expect( checkLink( 'https://example.com/' ) ).toEqual( { href: 'https://example.com/', error: '' } );
		expect( checkLink( '  /about ' ).href ).toBe( '/about' );
		expect( checkLink( 'https://' ) ).toEqual( { href: '', error: '' } );
		expect( checkLink( '' ) ).toEqual( { href: '', error: '' } );
		expect( checkLink( 'javascript:alert(1)' ).href ).toBe( '' );
		expect( checkLink( 'javascript:alert(1)' ).error ).not.toBe( '' );
		// WordPress would cut this down to "Foo": refused, not stored half.
		expect( checkLink( '/wiki/Category:Foo' ).href ).toBe( '' );
	} );

	it( 'is a modal dialog with the field focused, a slide toggle (no checkbox) and Apply', () => {
		const onAnswer = jest.fn();
		const r = renderEditor( createElement( LinkDialog, { request: { href: '', newTab: false, hasLink: false }, onAnswer } ) );
		const dialog = r.container.querySelector( '[role="dialog"]' );
		expect( dialog.getAttribute( 'aria-modal' ) ).toBe( 'true' );
		expect( dialog.textContent ).toContain( 'Add link' );
		const input = dialog.querySelector( '#wee-link-url' );
		expect( input.ownerDocument.activeElement ).toBe( input );
		expect( dialog.querySelector( 'input[type="checkbox"]' ) ).toBeNull();
		expect( byText( r.container, 'button', 'Remove link' ) ).toBeNull();
		const apply = byText( r.container, 'button', 'Apply' );
		expect( apply.disabled ).toBe( true );

		change( input, 'javascript:alert(1)' );
		expect( dialog.querySelector( '[role="alert"]' ) ).not.toBeNull();
		expect( apply.disabled ).toBe( true );

		change( input, 'https://example.com/x' );
		expect( dialog.querySelector( '[role="alert"]' ) ).toBeNull();
		click( dialog.querySelector( '[role="switch"]' ) );
		expect( dialog.querySelector( '[role="switch"]' ).getAttribute( 'aria-checked' ) ).toBe( 'true' );
		click( apply );
		expect( onAnswer ).toHaveBeenCalledWith( { href: 'https://example.com/x', newTab: true } );
		r.unmount();
	} );

	it( 'an existing link: Edit link title, its values, Remove link; Escape cancels', () => {
		const onAnswer = jest.fn();
		const r = renderEditor( createElement( LinkDialog, { request: { href: '/old', newTab: true, hasLink: true }, onAnswer } ) );
		const dialog = r.container.querySelector( '[role="dialog"]' );
		expect( dialog.textContent ).toContain( 'Edit link' );
		expect( dialog.querySelector( '#wee-link-url' ).value ).toBe( '/old' );
		expect( dialog.querySelector( '[role="switch"]' ).getAttribute( 'aria-checked' ) ).toBe( 'true' );
		click( byText( r.container, 'button', 'Remove link' ) );
		expect( onAnswer ).toHaveBeenLastCalledWith( { remove: true } );
		act( () => {
			dialog.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true } ) );
		} );
		expect( onAnswer ).toHaveBeenLastCalledWith( null );
		r.unmount();
	} );

	it( 'never uses window.prompt', () => {
		const src = require( 'fs' ).readFileSync( require( 'path' ).resolve( __dirname, 'LinkDialog.js' ), 'utf8' );
		expect( src ).not.toMatch( /\b(?:window\.)?(?:prompt|confirm)\s*\(/ );
	} );
} );
