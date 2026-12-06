/**
 * Builds the store and mounts <App/> into an element.
 */
import { createRoot } from '@wordpress/element';
import { App } from './EditorApp';
import { createStore } from './store/createStore';
import { createReducer } from './store/reducer';
import { initialState } from './store/initialState';
import { readConfig } from './support/config';
import { createApi } from './support/api';
import { stripOneTimeArgs } from './support/cleanUrl';

/**
 * @param {Element} el        Mount point.
 * @param {Object}  [options] { config, api, win, rng, now } (defaults: the page).
 * @return {{root: Object, store: Object, config: Object}} Handles.
 */
export function mountEditor( el, options = {} ) {
	const win = options.win || window;
	const config = options.config || readConfig( win );
	const api = options.api || createApi();
	const store = createStore(
		createReducer( { elementMap: config.elementMap, rng: options.rng } ),
		initialState(),
		{ now: options.now }
	);
	// After a lock take over the address must not keep take_over/_wpnonce.
	stripOneTimeArgs( win );
	const root = createRoot( el );
	root.render( <App store={ store } config={ config } api={ api } win={ win } /> );
	return { root, store, config };
}

export default mountEditor;
