/**
 * Undo history of tree snapshots. Rapid edits of the same node and field
 * (within COALESCE_MS, timed by the action's `at`) collapse into one step.
 */

export const HISTORY_LIMIT = 100;
export const COALESCE_MS = 500;

export const emptyHistory = () => ( { past: [], future: [], lastKey: null, lastAt: 0 } );

/**
 * History after a change from `prevTree`.
 *
 * @param {Object}      history  History.
 * @param {Object}      prevTree Tree before the change.
 * @param {string|null} key      Coalescing key (null = never coalesce).
 * @param {number}      at       Time of the change in ms.
 * @return {Object} History.
 */
export function record( history, prevTree, key, at ) {
	const time = Number.isFinite( at ) ? at : 0;
	if (
		key !== null &&
		key === history.lastKey &&
		time - history.lastAt < COALESCE_MS &&
		history.past.length > 0
	) {
		return { ...history, future: [], lastAt: time };
	}
	const past = [ ...history.past, prevTree ];
	return {
		past: past.length > HISTORY_LIMIT ? past.slice( past.length - HISTORY_LIMIT ) : past,
		future: [],
		lastKey: key,
		lastAt: time,
	};
}

/**
 * Step back: { history, tree } or null when there is nothing to undo.
 *
 * @param {Object} history History.
 * @param {Object} tree    Current tree.
 * @return {Object|null} Result.
 */
export function undo( history, tree ) {
	if ( history.past.length === 0 ) {
		return null;
	}
	return {
		tree: history.past[ history.past.length - 1 ],
		history: {
			past: history.past.slice( 0, -1 ),
			future: [ tree, ...history.future ],
			lastKey: null,
			lastAt: 0,
		},
	};
}

/**
 * Step forward: { history, tree } or null.
 *
 * @param {Object} history History.
 * @param {Object} tree    Current tree.
 * @return {Object|null} Result.
 */
export function redo( history, tree ) {
	if ( history.future.length === 0 ) {
		return null;
	}
	return {
		tree: history.future[ 0 ],
		history: {
			past: [ ...history.past, tree ].slice( -HISTORY_LIMIT ),
			future: history.future.slice( 1 ),
			lastKey: null,
			lastAt: 0,
		},
	};
}
