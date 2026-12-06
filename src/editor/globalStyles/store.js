/**
 * A small store for the global styles being edited in the Site tab:
 * { data, saved, dirty, saving, error, failed ('save'|'undo'|null),
 *   revision, hasPrevious }.
 *
 * - update( patch ) changes the draft (patch: { colors | fonts | sizes |
 *   showThemeColors }) and bumps `revision`, so the canvas re-renders with
 *   the draft (POST /render sends it as `global_styles`).
 * - save() posts the draft (POST /global-styles) and keeps the server's
 *   cleaned copy; revert() goes back to the last saved copy.
 * - redoLastUndo() brings back the save that undoLastSave() took off (hasNext).
 * - undoLastSave() (P5) asks the server to restore the save before the last
 *   one (POST /global-styles/revert, one level; a second undo redoes);
 *   only when there is one (`hasPrevious`) and the draft has no changes.
 *
 * Kept apart from the document store: global styles are not part of the
 * page, have their own Save button and are not in the page's undo history.
 */
import { sanitizeGlobalStyles } from './model';

const same = ( a, b ) => JSON.stringify( a ) === JSON.stringify( b );

/**
 * @param {Object} options
 * @param {Object} options.initial Normalized tokens (config.globalStyles.data).
 * @param {Object} options.api     Api with saveGlobalStyles( data ) and revertGlobalStyles().
 * @param {boolean} [options.hasPrevious] Whether the server keeps an earlier save.
 * @return {Object} Store: getState, subscribe, update, save, revert, undoLastSave.
 */
export function createGlobalStylesStore( { initial, api, hasPrevious = false, hasNext = false } ) {
	const start = sanitizeGlobalStyles( initial );
	let state = { data: start, saved: start, dirty: false, saving: false, error: null, failed: null, revision: 0, hasPrevious: hasPrevious === true, hasNext: hasNext === true };
	const listeners = new Set();

	const set = ( patch ) => {
		state = { ...state, ...patch };
		listeners.forEach( ( l ) => l( state ) );
	};

	return {
		getState: () => state,
		subscribe( listener ) {
			listeners.add( listener );
			return () => listeners.delete( listener );
		},
		update( patch ) {
			const data = { ...state.data, ...patch };
			set( { data, dirty: ! same( data, state.saved ), revision: state.revision + 1, error: null } );
		},
		revert() {
			set( { data: state.saved, dirty: false, revision: state.revision + 1, error: null } );
		},
		save() {
			if ( state.saving ) {
				return Promise.resolve( false );
			}
			const sent = state.data;
			const before = state.saved;
			set( { saving: true, error: null, failed: null } );
			return Promise.resolve()
				.then( () => api.saveGlobalStyles( sent ) )
				.then(
					( response ) => {
						const stored = sanitizeGlobalStyles( response && response.data ? response.data : sent );
						// Edits made while saving stay in the draft.
						const data = same( state.data, sent ) ? stored : state.data;
						const previous =
							response && typeof response.hasPrevious === 'boolean' ? response.hasPrevious : state.hasPrevious || ! same( stored, before );
						set( { saved: stored, data, dirty: ! same( data, stored ), saving: false, revision: state.revision + 1, hasPrevious: previous, hasNext: false } );
						return true;
					},
					( error ) => {
						set( { saving: false, error: ( error && error.message ) || 'error', failed: 'save' } );
						return false;
					}
				);
		},
		undoLastSave() {
			if ( state.saving || state.dirty || ! state.hasPrevious || ! api || typeof api.revertGlobalStyles !== 'function' ) {
				return Promise.resolve( false );
			}
			set( { saving: true, error: null, failed: null } );
			return Promise.resolve()
				.then( () => api.revertGlobalStyles() )
				.then(
					( response ) => {
						const stored = sanitizeGlobalStyles( response && response.data ? response.data : state.saved );
						set( {
							saved: stored,
							data: stored,
							dirty: false,
							saving: false,
							revision: state.revision + 1,
							hasPrevious: !! ( response && response.hasPrevious ),
							hasNext: !! ( response && response.hasNext ),
						} );
						return true;
					},
					( error ) => {
						set( { saving: false, error: ( error && error.message ) || 'error', failed: 'undo' } );
						return false;
					}
				);
		},
		redoLastUndo() {
			if ( state.saving || state.dirty || ! state.hasNext || ! api || typeof api.redoGlobalStyles !== 'function' ) {
				return Promise.resolve( false );
			}
			set( { saving: true, error: null, failed: null } );
			return Promise.resolve()
				.then( () => api.redoGlobalStyles() )
				.then(
					( response ) => {
						const stored = sanitizeGlobalStyles( response && response.data ? response.data : state.saved );
						set( {
							saved: stored,
							data: stored,
							dirty: false,
							saving: false,
							revision: state.revision + 1,
							hasPrevious: !! ( response && response.hasPrevious ),
							hasNext: !! ( response && response.hasNext ),
						} );
						return true;
					},
					( error ) => {
						set( { saving: false, error: ( error && error.message ) || 'error', failed: 'redo' } );
						return false;
					}
				);
		},
	};
}
