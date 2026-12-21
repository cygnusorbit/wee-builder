import { createElement } from '@wordpress/element';
import { TopBar, saveButtonState } from './TopBar';
import { setPostStatus, updateContent } from '../store/actions';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, click, key, byLabel, byText, act } from '../test-utils/editor-render';

const mount = ( props = {}, options = {} ) => renderEditor( createElement( TopBar, { onSave: () => {}, ...props } ), { tree: sampleTree(), ...options } );
const menu = ( r ) => r.container.querySelector( '[role="menu"]' );

describe( 'TopBar split save button', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'a clean unpublished page can be published', () => {
		expect( saveButtonState( { dirty: false }, 'draft' ) ).toEqual( { label: 'Publish', disabled: false } );
		expect( saveButtonState( { dirty: false }, 'publish' ) ).toEqual( { label: 'Saved', disabled: true } );
	} );

	it( 'Publish asks for status publish; Update and Retry are plain saves', () => {
		const onSave = jest.fn();
		const r = mount( { onSave } );
		act( () => r.store.dispatch( setPostStatus( 'draft', '' ) ) );
		const main = () => r.container.querySelector( '.wee-split__main' );
		expect( main().textContent ).toBe( 'Publish' );
		click( main() );
		expect( onSave ).toHaveBeenLastCalledWith( { status: 'publish' } );
		act( () => r.store.dispatch( setPostStatus( 'publish', '' ) ) );
		act( () => r.store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) ) );
		expect( main().textContent ).toBe( 'Update' );
		click( main() );
		expect( onSave ).toHaveBeenLastCalledWith( undefined );
		r.unmount();
	} );

	it( 'the chevron opens a menu with Save Draft, Save as Template, View Page', () => {
		const onSave = jest.fn();
		const onSaveTemplate = jest.fn();
		const r = mount( { onSave, onSaveTemplate } );
		act( () => r.store.dispatch( setPostStatus( 'draft', 'http://localhost/?p=1&preview=true' ) ) );
		const toggle = byLabel( r.container, 'More save options' );
		expect( toggle.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		click( toggle );
		expect( toggle.getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		expect( Array.from( menu( r ).querySelectorAll( '[role="menuitem"]' ) ).map( ( n ) => n.textContent ) ).toEqual( [ 'Save Draft', 'Save as Template', 'View Page' ] );
		expect( menu( r ).querySelector( 'a' ).getAttribute( 'href' ) ).toBe( 'http://localhost/?p=1&preview=true' );
		click( byText( menu( r ), 'button', 'Save Draft' ) );
		expect( onSave ).toHaveBeenLastCalledWith( { status: 'draft' } );
		expect( menu( r ) ).toBeNull();
		click( toggle );
		click( byText( menu( r ), 'button', 'Save as Template' ) );
		expect( onSaveTemplate ).toHaveBeenCalledTimes( 1 );
		r.unmount();
	} );

	it( 'a live page offers Switch to Draft; Escape closes the menu', () => {
		const r = mount();
		click( byLabel( r.container, 'More save options' ) );
		expect( byText( menu( r ), 'button', 'Switch to Draft' ) ).not.toBeNull();
		key( menu( r ).querySelector( '[role="menuitem"]' ), 'keydown', 'Escape' );
		expect( menu( r ) ).toBeNull();
		r.unmount();
	} );

	it( 'keeps the Preview link next to the keyboard shortcuts button', () => {
		const r = mount();
		const keys = byLabel( r.container, 'Keyboard shortcuts' );
		expect( keys.querySelector( '.wee-ui-icon--keyboard' ) ).not.toBeNull();
		expect( keys.nextElementSibling ).toBeNull();
		expect( keys.parentElement.nextElementSibling.getAttribute( 'aria-label' ) ).toBe( 'Preview (opens in a new tab)' );
		r.unmount();
	} );

	it( 'shows a search button only when given a handler', () => {
		const onSearch = jest.fn();
		const r = mount( { onSearch } );
		click( byLabel( r.container, 'Search' ) );
		expect( onSearch ).toHaveBeenCalledTimes( 1 );
		r.unmount();
		const plain = mount();
		expect( byLabel( plain.container, 'Search' ) ).toBeNull();
		plain.unmount();
	} );
} );
