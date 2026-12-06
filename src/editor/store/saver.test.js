import { createSaver } from './saver';
import { updateContent } from './actions';
import { makeStore, fakeApi } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';

describe( 'saver', () => {
	it( 'saves the tree and clears dirty', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) );
		const api = fakeApi();
		const save = createSaver( { store, api, postId: 42 } );
		const p = save();
		expect( store.getState().saving ).toBe( true );
		expect( save() ).toBe( p ); // one request at a time
		await expect( p ).resolves.toBe( true );
		expect( api.saveDocument ).toHaveBeenCalledTimes( 1 );
		expect( api.saveDocument.mock.calls[ 0 ][ 0 ] ).toBe( 42 );
		expect( store.getState().dirty ).toBe( false );
		expect( store.getState().saving ).toBe( false );
	} );

	it( 'reports a failure with a toast and keeps dirty', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) );
		const api = fakeApi( { saveDocument: jest.fn( () => Promise.reject( new Error( 'Forbidden' ) ) ) } );
		await expect( createSaver( { store, api, postId: 42 } )() ).resolves.toBe( false );
		const s = store.getState();
		expect( s.saveError ).toBe( 'Forbidden' );
		expect( s.dirty ).toBe( true );
		expect( s.toasts.map( ( t ) => [ t.message, t.kind ] ) ).toEqual( [ [ 'Forbidden', 'error' ] ] );
	} );

	it( 'sends nothing while the page is locked by someone else', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) );
		const api = fakeApi();
		const save = createSaver( { store, api, postId: 42, isBlocked: () => true } );
		await expect( save() ).resolves.toBe( false );
		expect( api.saveDocument ).not.toHaveBeenCalled();
		expect( store.getState().dirty ).toBe( true );
		expect( store.getState().toasts[ 0 ].kind ).toBe( 'error' );
	} );

	it( 'learns about a lock taken meanwhile from the 409 answer and keeps the changes', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) );
		const error = Object.assign( new Error( 'Bob is editing this page.' ), {
			code: 'wee_builder_locked',
			data: { status: 409, lock: { locked: true, name: 'Bob', takeOverUrl: 'http://x/take' } },
		} );
		const api = fakeApi( { saveDocument: jest.fn( () => Promise.reject( error ) ) } );
		const onLocked = jest.fn();
		await expect( createSaver( { store, api, postId: 42, onLocked } )() ).resolves.toBe( false );
		expect( onLocked ).toHaveBeenCalledWith( { locked: true, name: 'Bob', takeOverUrl: 'http://x/take' } );
		expect( store.getState().dirty ).toBe( true );
	} );

	it( 'does not call onLocked for other failures', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) );
		const api = fakeApi( { saveDocument: jest.fn( () => Promise.reject( new Error( 'Nope' ) ) ) } );
		const onLocked = jest.fn();
		await createSaver( { store, api, postId: 42, onLocked } )();
		expect( onLocked ).not.toHaveBeenCalled();
	} );
} );
