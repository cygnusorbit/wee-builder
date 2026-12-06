/**
 * The whole app with a fake api: load, layout, save button, Ctrl+S,
 * shortcuts on the window, leave-page warning, toasts.
 */
import { act } from 'react';
import { mountEditor } from './mount';
import { normalizeConfig } from './support/config';
import { sequenceRng } from './support/ids';
import { updateContent } from './store/actions';
import { rawConfig, sampleTree } from './test-utils/editor-config';
import { fakeApi, click, byText, byLabel } from './test-utils/editor-render';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await act( async () => {} );
	}
};

const mounted = [];

async function mount( api, overrides = {} ) {
	const el = document.createElement( 'div' );
	el.id = 'wee-editor-root';
	document.body.appendChild( el );
	let handles;
	act( () => {
		let time = 0;
		handles = mountEditor( el, { config: normalizeConfig( { ...rawConfig(), ...overrides } ), api, rng: sequenceRng( 0x200 ), now: () => ( time += 1000 ) } );
	} );
	await flush();
	let live = true;
	const app = {
		el,
		...handles,
		unmount: () => {
			if ( live ) {
				live = false;
				act( () => handles.root.unmount() );
			}
		},
	};
	mounted.push( app );
	return app;
}

describe( 'App', () => {
	afterEach( () => {
		mounted.splice( 0 ).forEach( ( app ) => app.unmount() );
		document.body.innerHTML = '';
	} );

	it( 'loads the document and lays out top bar, panel and canvas', async () => {
		const api = fakeApi( { getDocument: jest.fn( () => Promise.resolve( { tree: sampleTree() } ) ) } );
		const app = await mount( api );
		expect( api.getDocument ).toHaveBeenCalledWith( 42 );
		expect( app.store.getState().tree ).toEqual( sampleTree() );
		expect( app.store.getState().dirty ).toBe( false );
		expect( app.el.querySelector( '.wee-editor .wee-topbar' ) ).not.toBeNull();
		expect( app.el.querySelector( '.wee-editor .wee-panel' ) ).not.toBeNull();
		expect( app.el.querySelector( '.wee-editor .wee-canvas iframe' ) ).not.toBeNull();
		expect( app.el.querySelector( '.wee-navigator' ) ).toBeNull();
		click( byLabel( app.el, 'Navigator' ) );
		expect( app.el.querySelector( '.wee-navigator' ) ).not.toBeNull();
		expect( app.el.querySelector( '.wee-editor' ).className ).toContain( 'has-navigator' );
		app.unmount();
	} );

	it( 'Save button and Ctrl+S save; Ctrl+Z on the window undoes', async () => {
		const api = fakeApi( { getDocument: jest.fn( () => Promise.resolve( { tree: sampleTree() } ) ) } );
		const app = await mount( api );
		act( () => app.store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) ) );
		click( byText( app.el, 'button', 'Update' ) );
		await flush();
		expect( api.saveDocument ).toHaveBeenCalledTimes( 1 );
		expect( app.store.getState().dirty ).toBe( false );

		act( () => app.store.dispatch( updateContent( 'n_00000c03', { text: 'y' } ) ) );
		const e = new KeyboardEvent( 'keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true } );
		act( () => window.dispatchEvent( e ) );
		expect( e.defaultPrevented ).toBe( true );
		await flush();
		expect( api.saveDocument ).toHaveBeenCalledTimes( 2 );

		act( () => window.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'z', ctrlKey: true, bubbles: true } ) ) );
		expect( app.store.getState().tree.root[ 0 ].children[ 0 ].children[ 0 ].content.text ).toBe( 'x' );
		app.unmount();
	} );

	it.each( [
		[ 'publish', 0 ],
		[ 'future', 0 ],
		[ 'private', 0 ],
		[ 'draft', 1 ],
		[ 'pending', 1 ],
	] )( 'a %s post autosaves %i time(s) after 2 s', async ( status, saves ) => {
		jest.useFakeTimers();
		try {
			const api = fakeApi( { getDocument: jest.fn( () => Promise.resolve( { tree: sampleTree() } ) ) } );
			const app = await mount( api, { status } );
			act( () => app.store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) ) );
			act( () => jest.advanceTimersByTime( 5000 ) );
			await flush();
			expect( api.saveDocument ).toHaveBeenCalledTimes( saves );
			expect( app.store.getState().dirty ).toBe( saves === 0 );
			if ( saves === 0 ) {
				expect( app.el.querySelector( '.wee-topbar__unsaved' ) ).not.toBeNull();
				expect( app.el.querySelector( '.wee-save' ).textContent ).toBe( 'Update' );
			}
			app.unmount();
		} finally {
			jest.useRealTimers();
		}
	} );

	it( 'warns before leaving with unsaved changes only', async () => {
		const app = await mount( fakeApi() );
		const clean = new Event( 'beforeunload', { cancelable: true } );
		window.dispatchEvent( clean );
		expect( clean.defaultPrevented ).toBe( false );
		act( () => app.store.dispatch( { type: 'INSERT_PRESET', key: '1_1', index: 0, at: 0 } ) );
		const dirty = new Event( 'beforeunload', { cancelable: true } );
		window.dispatchEvent( dirty );
		expect( dirty.defaultPrevented ).toBe( true );
		app.unmount();
		const after = new Event( 'beforeunload', { cancelable: true } );
		window.dispatchEvent( after );
		expect( after.defaultPrevented ).toBe( false );
	} );

	it( 'shows a toast when loading fails', async () => {
		const app = await mount( fakeApi( { getDocument: jest.fn( () => Promise.reject( new Error( 'x' ) ) ) } ) );
		expect( app.el.querySelector( '[role="status"]' ).textContent ).toContain( 'The page could not be loaded.' );
		click( byLabel( app.el, 'Dismiss' ) );
		expect( app.el.querySelector( '.wee-toast' ) ).toBeNull();
		app.unmount();
	} );
} );
