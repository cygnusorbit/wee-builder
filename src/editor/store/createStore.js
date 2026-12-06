/**
 * A tiny external store (no @wordpress/data): getState, dispatch, subscribe.
 * dispatch stamps `at` (ms) from the injectable clock unless the action has
 * one, so history coalescing is testable.
 */

/**
 * @param {Function} reducer   ( state, action ) => state.
 * @param {Object}   state     Initial state.
 * @param {Object}   [options]
 * @param {Function} [options.now] Clock in ms (default Date.now).
 * @return {{getState: Function, dispatch: Function, subscribe: Function}} Store.
 */
export function createStore( reducer, state, { now = () => Date.now() } = {} ) {
	let current = state;
	const listeners = new Set();

	return {
		getState: () => current,
		dispatch( action ) {
			const stamped = typeof action.at === 'number' ? action : { ...action, at: now() };
			const next = reducer( current, stamped );
			if ( next !== current ) {
				const prev = current;
				current = next;
				listeners.forEach( ( l ) => l( current, prev ) );
			}
			return stamped;
		},
		subscribe( listener ) {
			listeners.add( listener );
			return () => listeners.delete( listener );
		},
	};
}
