/**
 * The global styles draft store: dirty tracking, save and revert.
 */
import { createGlobalStylesStore } from './store';

const INITIAL = { colors: [ { slug: 'primary', name: 'Primary', value: '#111111' } ], fonts: [], sizes: [], showThemeColors: true };

describe( 'global styles store', () => {
	it( 'updates the draft, marks it dirty and bumps the revision', () => {
		const store = createGlobalStylesStore( { initial: INITIAL, api: {} } );
		const seen = [];
		store.subscribe( ( s ) => seen.push( s.revision ) );
		expect( store.getState().dirty ).toBe( false );
		store.update( { showThemeColors: false } );
		expect( store.getState().dirty ).toBe( true );
		expect( store.getState().data.showThemeColors ).toBe( false );
		store.update( { showThemeColors: true } );
		expect( store.getState().dirty ).toBe( false );
		expect( seen ).toEqual( [ 1, 2 ] );
	} );

	it( 'saves through the API and keeps the cleaned copy', async () => {
		const api = { saveGlobalStyles: jest.fn( ( data ) => Promise.resolve( { data: { ...data, colors: [ { slug: 'brand', name: 'Brand', value: '#abc' } ] }, saved: true } ) ) };
		const store = createGlobalStylesStore( { initial: INITIAL, api } );
		store.update( { colors: [ { slug: 'Brand', name: 'Brand', value: '#ABC' } ] } );
		await expect( store.save() ).resolves.toBe( true );
		expect( api.saveGlobalStyles ).toHaveBeenCalledTimes( 1 );
		expect( store.getState() ).toMatchObject( { dirty: false, saving: false, error: null } );
		expect( store.getState().data.colors ).toEqual( [ { slug: 'brand', name: 'Brand', value: '#abc' } ] );
	} );

	it( 'reports errors and reverts', async () => {
		const api = { saveGlobalStyles: jest.fn( () => Promise.reject( new Error( 'nope' ) ) ) };
		const store = createGlobalStylesStore( { initial: INITIAL, api } );
		store.update( { fonts: [ { slug: 'body', name: 'Body', stack: 'serif' } ] } );
		await expect( store.save() ).resolves.toBe( false );
		expect( store.getState() ).toMatchObject( { dirty: true, saving: false, error: 'nope' } );
		store.revert();
		expect( store.getState().data ).toEqual( INITIAL );
		expect( store.getState().dirty ).toBe( false );
	} );
} );

describe( 'global styles undo last save (P5)', () => {
	const OTHER = { ...INITIAL, colors: [ { slug: 'primary', name: 'Primary', value: '#222222' } ] };

	it( 'is off until the server keeps an earlier save; a save turns it on', async () => {
		const api = { saveGlobalStyles: jest.fn( ( data ) => Promise.resolve( { data, saved: true, hasPrevious: true } ) ), revertGlobalStyles: jest.fn() };
		const store = createGlobalStylesStore( { initial: INITIAL, api } );
		expect( store.getState().hasPrevious ).toBe( false );
		await expect( store.undoLastSave() ).resolves.toBe( false );
		expect( api.revertGlobalStyles ).not.toHaveBeenCalled();
		store.update( { colors: OTHER.colors } );
		await store.save();
		expect( store.getState().hasPrevious ).toBe( true );
	} );

	it( 'restores the previous save from the server, never with unsaved changes', async () => {
		const api = { revertGlobalStyles: jest.fn( () => Promise.resolve( { data: OTHER, reverted: true, hasPrevious: true } ) ) };
		const store = createGlobalStylesStore( { initial: INITIAL, api, hasPrevious: true } );
		store.update( { showThemeColors: false } );
		await expect( store.undoLastSave() ).resolves.toBe( false );
		store.revert();
		const revision = store.getState().revision;
		await expect( store.undoLastSave() ).resolves.toBe( true );
		expect( api.revertGlobalStyles ).toHaveBeenCalledTimes( 1 );
		expect( store.getState() ).toMatchObject( { data: OTHER, saved: OTHER, dirty: false, saving: false, hasPrevious: true } );
		expect( store.getState().revision ).toBeGreaterThan( revision );
	} );

	it( 'reports a failed undo', async () => {
		const api = { revertGlobalStyles: () => Promise.reject( new Error( 'gone' ) ) };
		const store = createGlobalStylesStore( { initial: INITIAL, api, hasPrevious: true } );
		await expect( store.undoLastSave() ).resolves.toBe( false );
		expect( store.getState() ).toMatchObject( { error: 'gone', failed: 'undo', data: INITIAL, saving: false } );
	} );

	it( 'steps back and forward through several saves', async () => {
		const THIRD = { ...OTHER, colors: [ { slug: 'third', name: 'Third', value: '#333333' } ] };
		const api = {
			revertGlobalStyles: jest.fn()
				.mockResolvedValueOnce( { data: OTHER, hasPrevious: true, hasNext: true } )
				.mockResolvedValueOnce( { data: INITIAL, hasPrevious: false, hasNext: true } ),
			redoGlobalStyles: jest.fn()
				.mockResolvedValueOnce( { data: OTHER, hasPrevious: true, hasNext: true } )
				.mockResolvedValueOnce( { data: THIRD, hasPrevious: true, hasNext: false } ),
		};
		const store = createGlobalStylesStore( { initial: THIRD, api, hasPrevious: true } );
		await expect( store.redoLastUndo() ).resolves.toBe( false );
		await store.undoLastSave();
		expect( store.getState() ).toMatchObject( { data: OTHER, hasPrevious: true, hasNext: true } );
		await store.undoLastSave();
		expect( store.getState() ).toMatchObject( { data: INITIAL, hasPrevious: false, hasNext: true } );
		await expect( store.undoLastSave() ).resolves.toBe( false );
		await store.redoLastUndo();
		await store.redoLastUndo();
		expect( store.getState() ).toMatchObject( { data: THIRD, hasPrevious: true, hasNext: false, dirty: false } );
		expect( api.redoGlobalStyles ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'redo is refused with unsaved changes and a new save clears it', async () => {
		const api = { saveGlobalStyles: jest.fn( ( data ) => Promise.resolve( { data, saved: true, hasPrevious: true } ) ), redoGlobalStyles: jest.fn() };
		const store = createGlobalStylesStore( { initial: INITIAL, api, hasNext: true } );
		store.update( { showThemeColors: false } );
		await expect( store.redoLastUndo() ).resolves.toBe( false );
		await store.save();
		expect( store.getState().hasNext ).toBe( false );
		expect( api.redoGlobalStyles ).not.toHaveBeenCalled();
	} );

	it( 'reports a failed redo', async () => {
		const api = { redoGlobalStyles: () => Promise.reject( new Error( 'gone' ) ) };
		const store = createGlobalStylesStore( { initial: INITIAL, api, hasNext: true } );
		await expect( store.redoLastUndo() ).resolves.toBe( false );
		expect( store.getState() ).toMatchObject( { error: 'gone', failed: 'redo', saving: false } );
	} );
} );
