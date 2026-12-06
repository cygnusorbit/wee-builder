/**
 * React access to the global styles store: <GlobalStylesProvider value>,
 * useGlobalStyles() -> { state, theme, canEdit, store } or null when there
 * is no provider (fields then simply show no swatches).
 */
import { createContext, useContext, useSyncExternalStore, createElement } from '@wordpress/element';

const GlobalStylesContext = createContext( null );

const noop = () => () => {};
const nothing = () => null;

/**
 * @param {Object} props
 * @param {Object} props.store   createGlobalStylesStore() result.
 * @param {Object} props.theme   Theme tokens (read-only).
 * @param {boolean} props.canEdit Whether the user may save.
 */
export function GlobalStylesProvider( { store, theme, canEdit, children } ) {
	return createElement( GlobalStylesContext.Provider, { value: { store, theme, canEdit } }, children );
}

export function useGlobalStyles() {
	const ctx = useContext( GlobalStylesContext );
	const state = useSyncExternalStore( ctx ? ctx.store.subscribe : noop, ctx ? ctx.store.getState : nothing );
	return ctx ? { state, theme: ctx.theme, canEdit: ctx.canEdit, store: ctx.store } : null;
}
