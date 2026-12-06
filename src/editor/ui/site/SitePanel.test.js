/**
 * Site tab (global styles): third panel tab, colour list editor with the
 * "Show theme colours" slide toggle, fonts, sizes, validation, save and the
 * canvas re-render with the draft.
 */
import { createElement } from '@wordpress/element';
import { Panel } from '../Panel';
import { Canvas } from '../Canvas';
import { SitePanel } from './SitePanel';
import { setPanelTab } from '../../store/actions';
import { sampleTree } from '../../test-utils/editor-config';
import { renderEditor, fakeApi, click, change, byLabel, byText, act } from '../../test-utils/editor-render';
import { withGlobalStyles, SAMPLE_TOKENS } from '../../test-utils/global-styles';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await act( async () => {} );
	}
};

describe( 'Site tab', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'is the third panel tab', () => {
		const { element } = withGlobalStyles( createElement( Panel ) );
		const r = renderEditor( element, { tree: sampleTree() } );
		// The panel's own tabs (the Elements tab has Elements | Templates sub-tabs, P4b).
		const tabs = Array.from( r.container.querySelectorAll( '.wee-panel > [role="tablist"] [role="tab"]' ) ).map( ( t ) => t.textContent );
		expect( tabs ).toEqual( [ 'Elements', 'Settings', 'Site' ] );
		click( byText( r.container, '[role="tab"]', 'Site' ) );
		expect( r.store.getState().panelTab ).toBe( 'site' );
		expect( byText( r.container, 'h2', 'Global styles' ) ).not.toBeNull();
		r.unmount();
	} );

	it( 'edits colours, fonts and sizes as a draft and saves them', async () => {
		const api = { saveGlobalStyles: jest.fn( ( data ) => Promise.resolve( { data, saved: true } ) ) };
		const { element, store } = withGlobalStyles( createElement( SitePanel ), { api } );
		const r = renderEditor( element );
		const save = byText( r.container, 'button', 'Save global styles' );
		expect( save.disabled ).toBe( true );
		expect( byText( r.container, '.wee-site-panel__saved', 'All changes saved' ) ).not.toBeNull();

		// Add a colour: a fresh slug and a valid value; the draft is dirty.
		click( byText( r.container, 'button', 'Add colour' ) );
		expect( store.getState().data.colors.map( ( c ) => c.slug ) ).toEqual( [ 'primary', 'accent', 'color' ] );
		expect( store.getState().dirty ).toBe( true );
		expect( save.disabled ).toBe( false );

		// Rename and recolour it.
		const row = r.container.querySelector( '.wee-token[data-slug="color"]' );
		change( row.querySelector( '.wee-token__name' ), 'Brand' );
		change( byLabel( r.container, 'Value of Brand' ), 'rgb(1, 2, 3)' );
		expect( store.getState().data.colors[ 2 ] ).toEqual( { slug: 'color', name: 'Brand', value: 'rgb(1, 2, 3)' } );
		expect( row.querySelector( 'code' ).textContent ).toBe( 'var(--wee-color-color)' );

		// An invalid value is marked and blocks saving.
		change( byLabel( r.container, 'Value of Brand' ), 'url(x)' );
		expect( byLabel( r.container, 'Value of Brand' ).getAttribute( 'aria-invalid' ) ).toBe( 'true' );
		expect( save.disabled ).toBe( true );
		change( byLabel( r.container, 'Value of Brand' ), '#00ff00' );
		expect( save.disabled ).toBe( false );

		// Delete a colour.
		click( byLabel( r.container, 'Delete Accent' ) );
		expect( store.getState().data.colors.map( ( c ) => c.slug ) ).toEqual( [ 'primary', 'color' ] );

		// Theme colours: a slide toggle (role=switch), on by default.
		const toggle = r.container.querySelector( '[role="switch"]' );
		expect( toggle.getAttribute( 'aria-checked' ) ).toBe( 'true' );
		expect( byText( r.container, '.wee-theme-tokens__name', 'Base' ) ).not.toBeNull();
		click( toggle );
		expect( store.getState().data.showThemeColors ).toBe( false );
		expect( byText( r.container, '.wee-theme-tokens__name', 'Base' ) ).toBeNull();

		// Fonts and sizes.
		click( byText( r.container, 'button', 'Add font' ) );
		change( byLabel( r.container, 'Value of font' ), 'Inter, sans-serif' );
		click( byText( r.container, 'button', 'Add size' ) );
		change( byLabel( r.container, 'Value of size' ), 'clamp(1rem, 2vw, 2rem)' );
		expect( store.getState().data.fonts[ 1 ] ).toEqual( { slug: 'font', name: 'font', stack: 'Inter, sans-serif' } );
		expect( store.getState().data.sizes[ 2 ] ).toEqual( { slug: 'size', name: 'size', value: 'clamp(1rem, 2vw, 2rem)' } );

		click( save );
		await flush();
		expect( api.saveGlobalStyles ).toHaveBeenCalledTimes( 1 );
		expect( api.saveGlobalStyles.mock.calls[ 0 ][ 0 ].showThemeColors ).toBe( false );
		expect( store.getState().dirty ).toBe( false );
		r.unmount();
	} );

	it( 'discard goes back to the saved copy', () => {
		const { element, store } = withGlobalStyles( createElement( SitePanel ) );
		const r = renderEditor( element );
		click( byLabel( r.container, 'Delete Primary' ) );
		click( byText( r.container, 'button', 'Discard changes' ) );
		expect( store.getState().data ).toEqual( SAMPLE_TOKENS );
		r.unmount();
	} );

	it( 'Undo last save (P5): disabled without an earlier save or with unsaved changes, else restores it', async () => {
		const plain = withGlobalStyles( createElement( SitePanel ) );
		let r = renderEditor( plain.element );
		expect( byText( r.container, 'button', 'Undo last save' ).disabled ).toBe( true );
		r.unmount();

		const before = { ...SAMPLE_TOKENS, colors: [ { slug: 'old', name: 'Old', value: '#000000' } ] };
		const api = { revertGlobalStyles: jest.fn( () => Promise.resolve( { data: before, reverted: true, hasPrevious: true } ) ) };
		const { element, store } = withGlobalStyles( createElement( SitePanel ), { api, hasPrevious: true } );
		r = renderEditor( element );
		const undo = byText( r.container, 'button', 'Undo last save' );
		expect( undo.disabled ).toBe( false );
		click( byLabel( r.container, 'Delete Primary' ) );
		expect( undo.disabled ).toBe( true );
		click( byText( r.container, 'button', 'Discard changes' ) );
		expect( undo.disabled ).toBe( false );
		click( undo );
		await flush();
		expect( api.revertGlobalStyles ).toHaveBeenCalledTimes( 1 );
		expect( store.getState().data.colors[ 0 ].slug ).toBe( 'old' );
		expect( store.getState().dirty ).toBe( false );
		r.unmount();
	} );

	it( 'Redo: disabled until a save was undone, then brings it back', async () => {
		const plain = withGlobalStyles( createElement( SitePanel ) );
		let r = renderEditor( plain.element );
		expect( byText( r.container, 'button', 'Redo save' ).disabled ).toBe( true );
		r.unmount();

		const later = { ...SAMPLE_TOKENS, colors: [ { slug: 'later', name: 'Later', value: '#123456' } ] };
		const api = { redoGlobalStyles: jest.fn( () => Promise.resolve( { data: later, redone: true, hasPrevious: true, hasNext: false } ) ) };
		const { element, store } = withGlobalStyles( createElement( SitePanel ), { api, hasPrevious: true, hasNext: true } );
		r = renderEditor( element );
		const redo = byText( r.container, 'button', 'Redo save' );
		expect( redo.disabled ).toBe( false );
		click( redo );
		await flush();
		expect( api.redoGlobalStyles ).toHaveBeenCalledTimes( 1 );
		expect( store.getState().data.colors[ 0 ].slug ).toBe( 'later' );
		expect( byText( r.container, 'button', 'Redo save' ).disabled ).toBe( true );
		r.unmount();
	} );

	it( 'is read-only without edit_theme_options', () => {
		const { element } = withGlobalStyles( createElement( SitePanel ), { canEdit: false } );
		const r = renderEditor( element );
		expect( byText( r.container, 'button', 'Save global styles' ) ).toBeNull();
		expect( r.container.textContent ).toContain( 'Only users who can change the site design' );
		r.unmount();
	} );

	it( 'the canvas re-renders with the draft global styles', async () => {
		jest.useFakeTimers();
		const api = fakeApi();
		const { element, store } = withGlobalStyles( createElement( Canvas, {} ) );
		const r = renderEditor( element, { tree: sampleTree(), api } );
		act( () => jest.advanceTimersByTime( 150 ) );
		await flush();
		expect( api.renderDocument ).toHaveBeenCalledTimes( 1 );
		expect( api.renderDocument.mock.calls[ 0 ][ 2 ] ).toEqual( SAMPLE_TOKENS );

		act( () => store.update( { colors: [ { slug: 'brand', name: 'Brand', value: '#ff0000' } ] } ) );
		act( () => jest.advanceTimersByTime( 150 ) );
		await flush();
		expect( api.renderDocument ).toHaveBeenCalledTimes( 2 );
		expect( api.renderDocument.mock.calls[ 1 ][ 2 ].colors ).toEqual( [ { slug: 'brand', name: 'Brand', value: '#ff0000' } ] );
		act( () => r.store.dispatch( setPanelTab( 'site' ) ) );
		r.unmount();
		jest.useRealTimers();
	} );
} );
