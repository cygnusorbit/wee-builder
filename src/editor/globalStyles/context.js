/**
 * React access to the global styles store: <GlobalStylesProvider value>,
 * useGlobalStyles() -> { state, theme, managed, canEdit, store } or null when there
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
 * @param {Object} props.managed Colours set on the Options page, slug -> value (read-only).
 */
export function GlobalStylesProvider( { store, theme, canEdit, managed, managedLabels, children } ) {
	return createElement( GlobalStylesContext.Provider, { value: { store, theme, canEdit, managed: managed || {}, managedLabels: managedLabels || {} } }, children );
}

export function useGlobalStyles() {
	const ctx = useContext( GlobalStylesContext );
	const state = useSyncExternalStore( ctx ? ctx.store.subscribe : noop, ctx ? ctx.store.getState : nothing );
	return ctx ? { state, theme: ctx.theme, canEdit: ctx.canEdit, managed: ctx.managed, managedLabels: ctx.managedLabels, store: ctx.store } : null;
}
