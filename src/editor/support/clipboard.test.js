import { createClipboard, FALLBACK_MS } from './clipboard';
import { select } from '../store/actions';
import { makeStore } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';
import { locate } from '../model/tree';

const kids = ( store, id ) => locate( store.getState().tree, id ).node.children;

function clipEvent( type, text ) {
	const store = { 'text/plain': text || '' };
	return {
		type,
		target: document.body,
		clipboardData: { getData: ( k ) => store[ k ] || '', setData: ( k, v ) => ( store[ k ] = v ) },
		preventDefault: jest.fn(),
		store,
	};
}

describe( 'node clipboard', () => {
	let store;
	let config;
	let cb;
	beforeEach( () => {
		jest.useFakeTimers();
		( { store, config } = makeStore( { tree: sampleTree() } ) );
		cb = createClipboard( { store, elementMap: config.elementMap, nav: {} } );
	} );
	afterEach( () => jest.useRealTimers() );

	it( 'copy event puts the selection JSON on the clipboard; paste event inserts fresh copies after the selection', () => {
		store.dispatch( select( 'n_00000c03' ) );
		const copy = clipEvent( 'copy' );
		expect( cb.handleEvent( copy ) ).toBe( true );
		expect( copy.preventDefault ).toHaveBeenCalled();
		expect( JSON.parse( copy.store[ 'text/plain' ] ).nodes[ 0 ].type ).toBe( 'heading' );
		const paste = clipEvent( 'paste', copy.store[ 'text/plain' ] );
		expect( cb.handleEvent( paste ) ).toBe( true );
		const list = kids( store, 'n_00000c02' );
		expect( list ).toHaveLength( 3 );
		expect( list[ 1 ].type ).toBe( 'heading' );
		expect( list[ 1 ].id ).not.toBe( 'n_00000c03' );
		expect( store.getState().selectedId ).toBe( list[ 1 ].id );
	} );

	it( 'cut removes; paste of foreign text falls back to memory', () => {
		store.dispatch( select( 'n_00000c04' ) );
		cb.handleEvent( clipEvent( 'cut' ) );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 1 );
		store.dispatch( select( 'n_00000c05' ) );
		expect( cb.handleEvent( clipEvent( 'paste', 'just text' ) ) ).toBe( true );
		expect( kids( store, 'n_00000c05' )[ 0 ].type ).toBe( 'text' );
	} );

	it( 'leaves text fields and real text selections to the browser', () => {
		store.dispatch( select( 'n_00000c03' ) );
		const e = clipEvent( 'copy' );
		e.target = document.createElement( 'input' );
		expect( cb.handleEvent( e ) ).toBe( false );
		expect( cb.handleEvent( clipEvent( 'copy' ), { getSelection: () => 'some text' } ) ).toBe( false );
		expect( cb.handleEvent( clipEvent( 'paste', 'plain' ) ) ).toBe( false );
	} );

	const key = ( k, extra = {} ) => ( { key: k, metaKey: true, target: document.body, ...extra } );
	const noSelection = { getSelection: () => '' };

	it( 'keyboard (P5): copy and paste run from the keydown with memory, no clipboard event needed (Safari)', () => {
		store.dispatch( select( 'n_00000c03' ) );
		expect( cb.handleKey( key( 'c' ), noSelection ) ).toBe( true );
		expect( cb.hasContent() ).toBe( true );
		expect( cb.handleKey( key( 'v' ), noSelection ) ).toBe( true );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 3 );
		// Nothing waits for a timer.
		jest.advanceTimersByTime( FALLBACK_MS * 5 );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 3 );
	} );

	it( 'keyboard: cut removes at once; Ctrl works like Cmd', () => {
		store.dispatch( select( 'n_00000c04' ) );
		expect( cb.handleKey( key( 'x', { metaKey: false, ctrlKey: true } ), noSelection ) ).toBe( true );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 1 );
		store.dispatch( select( 'n_00000c05' ) );
		expect( cb.handleKey( key( 'v', { metaKey: false, ctrlKey: true } ), noSelection ) ).toBe( true );
		expect( kids( store, 'n_00000c05' )[ 0 ].type ).toBe( 'text' );
	} );

	it( 'keyboard: text fields, text selections, Alt, other keys and an empty selection are left to the browser', () => {
		store.dispatch( select( 'n_00000c03' ) );
		expect( cb.handleKey( key( 'c', { target: document.createElement( 'textarea' ) } ), noSelection ) ).toBe( false );
		expect( cb.handleKey( key( 'c', { target: { tagName: 'P', isContentEditable: true } } ), noSelection ) ).toBe( false );
		expect( cb.handleKey( key( 'c' ), { getSelection: () => 'words' } ) ).toBe( false );
		expect( cb.handleKey( key( 'c', { altKey: true } ), noSelection ) ).toBe( false );
		expect( cb.handleKey( key( 'c', { metaKey: false } ), noSelection ) ).toBe( false );
		expect( cb.handleKey( key( 'a' ), noSelection ) ).toBe( false );
		expect( cb.hasContent() ).toBe( false );
		store.dispatch( select( null ) );
		expect( cb.handleKey( key( 'c' ), noSelection ) ).toBe( false );
	} );

	it( 'keyboard copy also writes the system clipboard (best effort) of the window the key came from', () => {
		const writeText = jest.fn( () => Promise.resolve() );
		cb = createClipboard( { store, elementMap: config.elementMap } );
		store.dispatch( select( 'n_00000c03' ) );
		expect( cb.handleKey( key( 'c' ), { getSelection: () => '', navigator: { clipboard: { writeText } } } ) ).toBe( true );
		expect( writeText ).toHaveBeenCalledWith( expect.stringContaining( '"weeBuilder":1' ) );
		// A browser that refuses (throws or rejects) changes nothing.
		const refusing = { getSelection: () => '', navigator: { clipboard: { writeText: () => { throw new Error( 'no' ); } } } };
		expect( cb.handleKey( key( 'c' ), refusing ) ).toBe( true );
	} );

	it( 'keyboard paste with an empty memory leaves the key to the browser event, then tries navigator.clipboard', async () => {
		const other = createClipboard( { store, elementMap: config.elementMap, nav: {} } );
		store.dispatch( select( 'n_00000c03' ) );
		other.handleKey( key( 'c' ), noSelection );
		const text = other.copy();

		const readText = jest.fn( () => Promise.resolve( text ) );
		cb = createClipboard( { store, elementMap: config.elementMap, nav: { clipboard: { readText } } } );
		expect( cb.handleKey( key( 'v' ), noSelection ) ).toBe( false );
		// The browser's paste event came (Chrome/Firefox): it pastes, the read is cancelled.
		expect( cb.handleEvent( clipEvent( 'paste', text ) ) ).toBe( true );
		jest.advanceTimersByTime( FALLBACK_MS * 2 );
		expect( readText ).not.toHaveBeenCalled();
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 3 );

		// No event (Safari): the system clipboard is read after FALLBACK_MS.
		cb = createClipboard( { store, elementMap: config.elementMap, nav: { clipboard: { readText } } } );
		expect( cb.handleKey( key( 'v' ), noSelection ) ).toBe( false );
		jest.advanceTimersByTime( FALLBACK_MS );
		expect( readText ).toHaveBeenCalledTimes( 1 );
		await Promise.resolve();
		await Promise.resolve();
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 4 );
	} );

	it( 'pasting a container after a selected container works; unknown types are refused with a toast', () => {
		store.dispatch( select( 'n_00000c01' ) );
		const copy = clipEvent( 'copy' );
		cb.handleEvent( copy );
		cb.handleEvent( clipEvent( 'paste', copy.store[ 'text/plain' ] ) );
		expect( store.getState().tree.root ).toHaveLength( 2 );
		const before = store.getState().tree;
		expect( cb.paste( '{"weeBuilder":1,"nodes":[{"type":"nope"}]}' ) ).toBe( false );
		expect( store.getState().tree ).toBe( before );
		expect( store.getState().toasts.pop().kind ).toBe( 'error' );
	} );

	it( 'menu copy writes the system clipboard when there is one; menu paste prefers memory', async () => {
		const writeText = jest.fn( () => Promise.resolve() );
		const readText = jest.fn( () => Promise.resolve( '' ) );
		cb = createClipboard( { store, elementMap: config.elementMap, nav: { clipboard: { writeText, readText } } } );
		expect( await cb.pasteFromMenu() ).toBe( false );
		expect( readText ).toHaveBeenCalled();
		store.dispatch( select( 'n_00000c03' ) );
		expect( cb.copyFromMenu() ).toBe( true );
		expect( writeText ).toHaveBeenCalledWith( expect.stringContaining( '"weeBuilder":1' ) );
		expect( await cb.pasteFromMenu() ).toBe( true );
		expect( readText ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'menu paste says so when the system clipboard is empty, foreign or refused', async () => {
		const toasts = () => store.getState().toasts.filter( ( t ) => /Nothing to paste/.test( t.message ) ).length;
		cb = createClipboard( { store, elementMap: config.elementMap, nav: { clipboard: { readText: () => Promise.resolve( 'plain words' ) } } } );
		expect( await cb.pasteFromMenu() ).toBe( false );
		expect( toasts() ).toBe( 1 );
		cb = createClipboard( { store, elementMap: config.elementMap, nav: { clipboard: { readText: () => Promise.reject( new Error( 'NotAllowedError' ) ) } } } );
		expect( await cb.pasteFromMenu() ).toBe( false );
		expect( toasts() ).toBe( 2 );
		cb = createClipboard( { store, elementMap: config.elementMap, nav: {} } );
		expect( await cb.pasteFromMenu() ).toBe( false );
		expect( toasts() ).toBe( 3 );
	} );
} );
