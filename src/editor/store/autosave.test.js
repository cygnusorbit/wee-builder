import { startAutosave, AUTOSAVE_MS, AUTOSAVE_STATUSES, autosaveAllowed } from './autosave';
import { createSaver } from './saver';
import { updateContent, loadTree, setSaving, markSaved } from './actions';
import { makeStore, fakeApi } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await Promise.resolve();
	}
};

describe( 'autosave', () => {
	beforeEach( () => jest.useFakeTimers() );
	afterEach( () => jest.useRealTimers() );

	it( 'saves 2 s after the last change while dirty', () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const save = jest.fn();
		const stop = startAutosave( { store, save } );
		expect( AUTOSAVE_MS ).toBe( 2000 );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		jest.advanceTimersByTime( 1500 );
		store.dispatch( updateContent( 'n_00000c03', { text: 'ab' } ) );
		jest.advanceTimersByTime( 1999 );
		expect( save ).not.toHaveBeenCalled();
		jest.advanceTimersByTime( 1 );
		expect( save ).toHaveBeenCalledTimes( 1 );
		stop();
	} );

	it( 'does nothing for clean documents, UI-only changes or after stop()', () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const save = jest.fn();
		const stop = startAutosave( { store, save } );
		store.dispatch( loadTree( sampleTree() ) );
		jest.advanceTimersByTime( 5000 );
		expect( save ).not.toHaveBeenCalled();
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		stop();
		jest.advanceTimersByTime( 5000 );
		expect( save ).not.toHaveBeenCalled();
	} );

	it( 'cancels when the document is saved by other means', () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const save = jest.fn();
		startAutosave( { store, save } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		store.dispatch( setSaving( true ) );
		store.dispatch( markSaved( store.getState().revision ) );
		jest.advanceTimersByTime( 5000 );
		expect( save ).not.toHaveBeenCalled();
	} );

	it( 'saves again after a save that finished while the user kept editing', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		let resolve;
		const api = fakeApi( { saveDocument: jest.fn( () => new Promise( ( r ) => ( resolve = r ) ) ) } );
		const save = createSaver( { store, api, postId: 42 } );
		startAutosave( { store, save } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		jest.advanceTimersByTime( 2000 );
		expect( api.saveDocument ).toHaveBeenCalledTimes( 1 );
		store.dispatch( updateContent( 'n_00000c03', { text: 'ab' } ) ); // during the save
		jest.advanceTimersByTime( 2000 ); // timer fires while saving: skipped
		expect( api.saveDocument ).toHaveBeenCalledTimes( 1 );
		resolve( {} );
		await flush();
		expect( store.getState().dirty ).toBe( true );
		jest.advanceTimersByTime( 2000 );
		expect( api.saveDocument ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'autosaves only draft, auto-draft and pending posts', () => {
		expect( AUTOSAVE_STATUSES ).toEqual( [ 'draft', 'auto-draft', 'pending' ] );
		[ 'draft', 'auto-draft', 'pending' ].forEach( ( s ) => expect( autosaveAllowed( s ) ).toBe( true ) );
		[ 'publish', 'future', 'private', 'trash', '', undefined, null ].forEach( ( s ) =>
			expect( autosaveAllowed( s ) ).toBe( false )
		);
	} );

	it.each( [ 'publish', 'future', 'private' ] )( 'never autosaves a %s post', ( status ) => {
		const { store } = makeStore( { tree: sampleTree() } );
		const save = jest.fn();
		const stop = startAutosave( { store, save, status } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		jest.advanceTimersByTime( 10000 );
		expect( store.getState().dirty ).toBe( true );
		expect( save ).not.toHaveBeenCalled();
		stop();
	} );

	it.each( [ 'draft', 'auto-draft', 'pending' ] )( 'autosaves a %s post', ( status ) => {
		const { store } = makeStore( { tree: sampleTree() } );
		const save = jest.fn();
		const stop = startAutosave( { store, save, status } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		jest.advanceTimersByTime( 2000 );
		expect( save ).toHaveBeenCalledTimes( 1 );
		stop();
	} );

	it( 'does not retry a failed save until the next change', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const api = fakeApi( { saveDocument: jest.fn( () => Promise.reject( new Error( 'x' ) ) ) } );
		startAutosave( { store, save: createSaver( { store, api, postId: 42 } ) } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		jest.advanceTimersByTime( 2000 );
		await flush();
		jest.advanceTimersByTime( 10000 );
		expect( api.saveDocument ).toHaveBeenCalledTimes( 1 );
		store.dispatch( updateContent( 'n_00000c03', { text: 'b' } ) );
		jest.advanceTimersByTime( 2000 );
		expect( api.saveDocument ).toHaveBeenCalledTimes( 2 );
	} );
} );
