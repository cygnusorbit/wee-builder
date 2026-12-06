/**
 * The editor state shape.
 */
import { emptyTree, coerceTree } from '../model/tree';
import { emptyHistory } from './history';

/**
 * @param {Object} [tree] Starting tree.
 * @return {Object} State.
 */
export function initialState( tree ) {
	return {
		tree: tree ? coerceTree( tree ) : emptyTree(),
		selectedId: null,
		// Every selected id (Shift/Ctrl/Cmd-click); selectedId is the primary one.
		selectedIds: [],
		hoverId: null,
		// Set by a "+" button on the canvas: the next element click inserts here.
		insertTarget: null,
		device: 'desktop',
		panelTab: 'elements',
		settingsTab: 'content',
		history: emptyHistory(),
		dirty: false,
		saving: false,
		saveError: null,
		navigatorOpen: false,
		// Bumped on every tree change; a save remembers it (see markSaved).
		revision: 0,
		toasts: [],
		toastSeq: 0,
	};
}
