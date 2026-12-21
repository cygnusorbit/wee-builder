/**
 * Autosave: saves AUTOSAVE_MS after the last tree change while the document
 * is dirty. A failed save is not retried until the next change.
 *
 * Only unpublished posts autosave (AUTOSAVE_STATUSES: draft, auto-draft,
 * pending). A published, scheduled or private post is live, so its changes
 * are saved only by the Update button or Ctrl/Cmd+S.
 */
import { debounce } from '../support/debounce';

export const AUTOSAVE_MS = 2000;

export const AUTOSAVE_STATUSES = Object.freeze( [ 'draft', 'auto-draft', 'pending' ] );

/**
 * Whether a post with this status autosaves.
 *
 * @param {*} status Post status.
 * @return {boolean} True for draft, auto-draft and pending.
 */
export function autosaveAllowed( status ) {
	return AUTOSAVE_STATUSES.includes( status );
}

/**
 * @param {Object}   options
 * @param {Object}   options.store   Store.
 * @param {Function} options.save    () => Promise.
 * @param {number}   [options.delay] Delay in ms.
 * @param {string}   [options.status] Post status; when given and not in
 *                                    AUTOSAVE_STATUSES, autosave is off.
 * @param {Function} [options.getStatus] () => current status; looked up at
 *                                    every save, so Publish / Save Draft take
 *                                    effect without restarting autosave.
 * @return {Function} stop().
 */
export function startAutosave( { store, save, delay = AUTOSAVE_MS, status, getStatus } ) {
	if ( typeof getStatus !== 'function' && status !== undefined && ! autosaveAllowed( status ) ) {
		return () => {};
	}

	const later = debounce( () => {
		const state = store.getState();
		const current = typeof getStatus === 'function' ? getStatus() : status;
		if ( current !== undefined && ! autosaveAllowed( current ) ) {
			return;
		}
		if ( state.dirty && ! state.saving ) {
			save();
		}
	}, delay );

	const unsubscribe = store.subscribe( ( state, prev ) => {
		const changed = state.revision !== prev.revision;
		const savedWhileEditing = prev.saving && ! state.saving && ! state.saveError && state.dirty;
		if ( state.dirty && ( changed || savedWhileEditing ) ) {
			later();
		} else if ( ! state.dirty ) {
			later.cancel();
		}
	} );

	return () => {
		later.cancel();
		unsubscribe();
	};
}
