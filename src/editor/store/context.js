/**
 * React bindings for the store: <StoreProvider store config api>, and hooks
 * useSelect( selector ), useDispatch(), useConfig(), useApi().
 */
import { createContext, useContext, useSyncExternalStore, createElement } from '@wordpress/element';

export const EditorContext = createContext( null );

export function StoreProvider( { store, config, api, children } ) {
	return createElement( EditorContext.Provider, { value: { store, config, api } }, children );
}

function useEditor() {
	const value = useContext( EditorContext );
	if ( ! value ) {
		throw new Error( 'Wee-Builder: StoreProvider is missing' );
	}
	return value;
}

/**
 * @param {Function} selector ( state ) => value. Must return a stable value
 *                            (a piece of state, not a new object).
 * @return {*} Selected value.
 */
export function useSelect( selector ) {
	const { store } = useEditor();
	return useSyncExternalStore( store.subscribe, () => selector( store.getState() ) );
}

export const useDispatch = () => useEditor().store.dispatch;
export const useStore = () => useEditor().store;
export const useConfig = () => useEditor().config;
export const useApi = () => useEditor().api;
