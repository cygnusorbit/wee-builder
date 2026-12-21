import { createSaver } from './saver';
import { startAutosave } from './autosave';
import { updateContent } from './actions';
import { makeStore, fakeApi } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';

describe( 'saver: Publish / Save Draft', () => {
	it( 'sends the status and keeps the answer in the state', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const api = fakeApi( { saveDocument: jest.fn( ( id, tree, status ) => Promise.resolve( { tree, saved: true, status, viewUrl: 'http://x/page' } ) ) } );
		const save = createSaver( { store, api, postId: 42 } );
		await expect( save( { status: 'publish' } ) ).resolves.toBe( true );
		expect( api.saveDocument.mock.calls[ 0 ][ 2 ] ).toBe( 'publish' );
		expect( store.getState().postStatus ).toBe( 'publish' );
		expect( store.getState().viewUrl ).toBe( 'http://x/page' );
	} );

	it( 'a plain save sends no status; an unknown one is ignored', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const api = fakeApi();
		const save = createSaver( { store, api, postId: 42 } );
		await save();
		await save( { status: 'trash' } );
		expect( api.saveDocument.mock.calls.map( ( c ) => c.length ) ).toEqual( [ 2, 2 ] );
	} );

	it( 'a status asked during a save runs right after it', async () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const api = fakeApi();
		const save = createSaver( { store, api, postId: 42 } );
		const first = save();
		const second = save( { status: 'draft' } );
		await Promise.all( [ first, second ] );
		expect( api.saveDocument ).toHaveBeenCalledTimes( 2 );
		expect( api.saveDocument.mock.calls[ 1 ][ 2 ] ).toBe( 'draft' );
	} );
} );

describe( 'autosave follows the live status', () => {
	beforeEach( () => jest.useFakeTimers() );
	afterEach( () => jest.useRealTimers() );

	it( 'saves after Switch to Draft and stops after Publish', () => {
		const { store } = makeStore( { tree: sampleTree() } );
		const save = jest.fn();
		let status = 'publish';
		const stop = startAutosave( { store, save, status, getStatus: () => status } );
		store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) );
		jest.advanceTimersByTime( 5000 );
		expect( save ).not.toHaveBeenCalled();
		status = 'draft';
		store.dispatch( updateContent( 'n_00000c03', { text: 'b' } ) );
		jest.advanceTimersByTime( 2000 );
		expect( save ).toHaveBeenCalledTimes( 1 );
		stop();
	} );
} );
