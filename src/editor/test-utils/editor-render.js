/**
 * Render helpers for editor UI tests: a real store + React 18 root in jsdom,
 * `act` from react (installed through @wordpress/element), and DOM event
 * helpers that work with React's controlled inputs.
 */
import { act } from 'react';
import { createRoot, createElement } from '@wordpress/element';
import { StoreProvider } from '../store/context';
import { createStore } from '../store/createStore';
import { createReducer } from '../store/reducer';
import { initialState } from '../store/initialState';
import { normalizeConfig } from '../support/config';
import { sequenceRng } from '../support/ids';
import { rawConfig } from './editor-config';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

export function makeStore( { config = normalizeConfig( rawConfig() ), tree, now } = {} ) {
	const store = createStore(
		createReducer( { elementMap: config.elementMap, rng: sequenceRng( 0x100 ) } ),
		initialState( tree ),
		{ now: now || ( () => 0 ) }
	);
	return { store, config };
}

export function fakeApi( overrides = {} ) {
	return {
		calls: [],
		getDocument: jest.fn( () => Promise.resolve( { tree: { version: 1, root: [] } } ) ),
		saveDocument: jest.fn( ( id, tree ) => Promise.resolve( { tree, saved: true } ) ),
		renderDocument: jest.fn( () => Promise.resolve( { html: '<div data-wee-id="x"></div>', css: '' } ) ),
		...overrides,
	};
}

/**
 * Render `element` inside a StoreProvider. Returns { container, store,
 * config, api, unmount }.
 */
export function renderEditor( element, options = {} ) {
	const { store, config } = options.store ? options : makeStore( options );
	const api = options.api || fakeApi();
	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = createRoot( container );
	act( () => {
		root.render( createElement( StoreProvider, { store, config, api }, element ) );
	} );
	return {
		container,
		store,
		config,
		api,
		unmount() {
			act( () => root.unmount() );
			container.remove();
		},
	};
}

export function renderPlain( element ) {
	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = createRoot( container );
	act( () => root.render( element ) );
	return {
		container,
		rerender: ( next ) => act( () => root.render( next ) ),
		unmount() {
			act( () => root.unmount() );
			container.remove();
		},
	};
}

export function click( el ) {
	act( () => {
		el.dispatchEvent( new MouseEvent( 'click', { bubbles: true, cancelable: true, detail: 1 } ) );
	} );
}

/** Open a Dropdown trigger and choose the option whose data-value is `value`. */
export function pick( trigger, value ) {
	if ( trigger.getAttribute( 'aria-expanded' ) !== 'true' ) {
		click( trigger );
	}
	const root = trigger.parentElement || document;
	const opt = root.querySelector( '[role="option"][data-value="' + value + '"]' );
	if ( ! opt ) {
		throw new Error( 'No dropdown option ' + value );
	}
	click( opt );
}

export function key( el, type, k, extra = {} ) {
	let event;
	act( () => {
		event = new KeyboardEvent( type, { key: k, bubbles: true, cancelable: true, ...extra } );
		el.dispatchEvent( event );
	} );
	return event;
}

/** Set a controlled input/select/textarea value the way React notices. */
export function change( el, value ) {
	const proto = Object.getPrototypeOf( el );
	const setter = Object.getOwnPropertyDescriptor( proto, 'value' ).set;
	act( () => {
		setter.call( el, value );
		el.dispatchEvent( new Event( el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true } ) );
	} );
}

export function byText( root, selector, text ) {
	return Array.from( root.querySelectorAll( selector ) ).find( ( n ) => n.textContent.trim() === text ) || null;
}

/** Element whose aria-label is exactly `label` (compared in JS, so any characters work). */
export function byLabel( root, label ) {
	return Array.from( root.querySelectorAll( '[aria-label]' ) ).find( ( n ) => n.getAttribute( 'aria-label' ) === label ) || null;
}

export { act };
