import { createShortcutHandler } from './shortcuts';
import { select, updateContent } from './actions';
import { makeStore } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';
import { findNode } from '../model/tree';

const ev = ( key, extra = {} ) => ( { key, preventDefault: jest.fn(), target: document.body, ...extra } );

describe( 'keyboard shortcuts', () => {
	let store;
	let save;
	let on;
	beforeEach( () => {
		( { store } = makeStore( { tree: sampleTree() } ) );
		save = jest.fn();
		on = createShortcutHandler( { store, save } );
	} );

	it( 'Ctrl+S and Cmd+S save, even while typing', () => {
		const e = ev( 's', { ctrlKey: true } );
		expect( on( e ) ).toBe( true );
		expect( e.preventDefault ).toHaveBeenCalled();
		on( ev( 'S', { metaKey: true, target: document.createElement( 'input' ) } ) );
		expect( save ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'undo / redo (Shift+Z and Y)', () => {
		store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) );
		on( ev( 'z', { ctrlKey: true } ) );
		expect( findNode( store.getState().tree, 'n_00000c03' ).content.text ).toBe( 'Hello' );
		on( ev( 'Z', { metaKey: true, shiftKey: true } ) );
		expect( findNode( store.getState().tree, 'n_00000c03' ).content.text ).toBe( 'x' );
		on( ev( 'z', { ctrlKey: true } ) );
		on( ev( 'y', { ctrlKey: true } ) );
		expect( findNode( store.getState().tree, 'n_00000c03' ).content.text ).toBe( 'x' );
	} );

	it( 'Ctrl+D duplicates, Delete removes, Escape deselects the selection', () => {
		store.dispatch( select( 'n_00000c04' ) );
		on( ev( 'd', { ctrlKey: true } ) );
		expect( findNode( store.getState().tree, 'n_00000c02' ).children ).toHaveLength( 3 );
		const copy = store.getState().selectedId;
		on( ev( 'Delete' ) );
		expect( findNode( store.getState().tree, copy ) ).toBeNull();
		store.dispatch( select( 'n_00000c03' ) );
		on( ev( 'Escape' ) );
		expect( store.getState().selectedId ).toBeNull();
	} );

	it( 'leaves text fields alone and ignores other keys', () => {
		store.dispatch( select( 'n_00000c03' ) );
		const input = document.createElement( 'textarea' );
		const e = ev( 'Delete', { target: input } );
		expect( on( e ) ).toBe( false );
		expect( e.preventDefault ).not.toHaveBeenCalled();
		expect( on( ev( 'z', { ctrlKey: true, target: input } ) ) ).toBe( false );
		expect( on( ev( '[' ) ) ).toBe( false );
		expect( on( ev( ']' ) ) ).toBe( false );
		expect( on( ev( 'Delete', { target: { tagName: 'DIV', isContentEditable: true } } ) ) ).toBe( false );
		expect( findNode( store.getState().tree, 'n_00000c03' ) ).not.toBeNull();
		store.dispatch( select( null ) );
		expect( on( ev( 'Delete' ) ) ).toBe( false );
		expect( on( ev( 'd', { ctrlKey: true } ) ) ).toBe( false );
	} );
} );
