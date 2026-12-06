/**
 * Shortcuts added in P3: Backspace, multi-selection delete/duplicate,
 * Alt+arrows, clipboard keys (handled from the keydown since P5).
 */
import { createShortcutHandler, shortcutList, selectionOf } from './shortcuts';
import { select } from './actions';
import { makeStore } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';
import { findNode, locate } from '../model/tree';

const ev = ( key, extra = {} ) => ( { key, preventDefault: jest.fn(), target: document.body, ...extra } );
const kids = ( store, id ) => locate( store.getState().tree, id ).node.children.map( ( c ) => c.id );

describe( 'P3 shortcuts', () => {
	let store;
	let on;
	let clipboard;
	beforeEach( () => {
		( { store } = makeStore( { tree: sampleTree() } ) );
		clipboard = { handleKey: jest.fn( ( e ) => e.key !== 'v' ) };
		on = createShortcutHandler( { store, save: jest.fn(), clipboard } );
	} );

	it( 'Backspace and Delete remove every selected node', () => {
		store.dispatch( select( 'n_00000c03' ) );
		store.dispatch( select( 'n_00000c04', 'toggle' ) );
		const e = ev( 'Backspace' );
		expect( on( e ) ).toBe( true );
		expect( e.preventDefault ).toHaveBeenCalled();
		expect( kids( store, 'n_00000c02' ) ).toEqual( [] );
	} );

	it( 'Ctrl+D duplicates every selected node', () => {
		store.dispatch( select( 'n_00000c03' ) );
		store.dispatch( select( 'n_00000c04', 'toggle' ) );
		on( ev( 'd', { metaKey: true } ) );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 4 );
		expect( selectionOf( store.getState() ) ).toHaveLength( 2 );
	} );

	it( 'Alt+Up / Alt+Down move within the parent', () => {
		store.dispatch( select( 'n_00000c04' ) );
		on( ev( 'ArrowUp', { altKey: true } ) );
		expect( kids( store, 'n_00000c02' ) ).toEqual( [ 'n_00000c04', 'n_00000c03' ] );
		on( ev( 'ArrowUp', { altKey: true } ) );
		expect( kids( store, 'n_00000c02' ) ).toEqual( [ 'n_00000c04', 'n_00000c03' ] );
		on( ev( 'ArrowDown', { altKey: true } ) );
		expect( kids( store, 'n_00000c02' ) ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
	} );

	it( 'Alt+Left selects the parent, Alt+Right the first child', () => {
		store.dispatch( select( 'n_00000c03' ) );
		on( ev( 'ArrowLeft', { altKey: true } ) );
		expect( store.getState().selectedId ).toBe( 'n_00000c02' );
		on( ev( 'ArrowLeft', { altKey: true } ) );
		expect( store.getState().selectedId ).toBe( 'n_00000c01' );
		on( ev( 'ArrowLeft', { altKey: true } ) );
		expect( store.getState().selectedId ).toBe( 'n_00000c01' );
		on( ev( 'ArrowRight', { altKey: true } ) );
		expect( store.getState().selectedId ).toBe( 'n_00000c02' );
	} );

	it( 'Ctrl/Cmd+C / X / V go to clipboard.handleKey; the default is prevented only when it handled the key', () => {
		store.dispatch( select( 'n_00000c03' ) );
		const c = ev( 'c', { ctrlKey: true } );
		expect( on( c ) ).toBe( true );
		expect( c.preventDefault ).toHaveBeenCalled();
		on( ev( 'x', { metaKey: true } ) );
		const v = ev( 'v', { ctrlKey: true } );
		expect( on( v ) ).toBe( false );
		expect( v.preventDefault ).not.toHaveBeenCalled();
		expect( clipboard.handleKey.mock.calls.map( ( a ) => a[ 0 ].key ) ).toEqual( [ 'c', 'x', 'v' ] );
		expect( findNode( store.getState().tree, 'n_00000c03' ) ).not.toBeNull();
	} );

	it( 'with the real clipboard: copy and paste run from the keys alone (no copy/paste events, as in Safari)', () => {
		const { createClipboard } = require( '../support/clipboard' );
		const real = createClipboard( { store, elementMap: makeStore().config.elementMap, nav: {} } );
		const handler = createShortcutHandler( { store, save: jest.fn(), clipboard: real, win: { getSelection: () => '' } } );
		store.dispatch( select( 'n_00000c03' ) );
		expect( handler( ev( 'c', { metaKey: true } ) ) ).toBe( true );
		expect( handler( ev( 'v', { metaKey: true } ) ) ).toBe( true );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 3 );
		// Cut removes, paste puts it back after the selection.
		const cutId = kids( store, 'n_00000c02' )[ 2 ];
		store.dispatch( select( cutId ) );
		expect( handler( ev( 'x', { ctrlKey: true } ) ) ).toBe( true );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 2 );
		real.destroy();
	} );

	it( 'leaves inputs and contenteditable alone', () => {
		store.dispatch( select( 'n_00000c03' ) );
		const input = document.createElement( 'input' );
		expect( on( ev( 'Backspace', { target: input } ) ) ).toBe( false );
		expect( on( ev( 'c', { ctrlKey: true, target: input } ) ) ).toBe( false );
		expect( on( ev( 'ArrowUp', { altKey: true, target: { tagName: 'P', isContentEditable: true } } ) ) ).toBe( false );
		expect( clipboard.handleKey ).not.toHaveBeenCalled();
	} );

	it( 'Enter starts inline editing only when the focus is on nothing in particular', () => {
		const editText = jest.fn( () => true );
		const handler = createShortcutHandler( { store, save: jest.fn(), editText } );
		expect( handler( ev( 'Enter' ) ) ).toBe( false );
		store.dispatch( select( 'n_00000c03' ) );
		expect( handler( ev( 'Enter', { target: document.createElement( 'button' ) } ) ) ).toBe( false );
		expect( handler( ev( 'Enter' ) ) ).toBe( true );
		expect( editText ).toHaveBeenCalledWith( 'n_00000c03' );
		const refuse = createShortcutHandler( { store, save: jest.fn(), editText: () => false } );
		expect( refuse( ev( 'Enter' ) ) ).toBe( false );
	} );

	it( 'lists every shortcut for the popover', () => {
		const list = shortcutList( ( s ) => s );
		expect( list.length ).toBeGreaterThan( 10 );
		list.forEach( ( row ) => expect( row ).toHaveLength( 2 ) );
	} );
} );
