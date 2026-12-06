/**
 * React access to the template library store: <TemplatesProvider store>,
 * useTemplates() -> { state, store } or null without a provider.
 */
import { createContext, useContext, useSyncExternalStore, createElement } from '@wordpress/element';

const TemplatesContext = createContext( null );

const noop = () => () => {};
const nothing = () => null;

export function TemplatesProvider( { store, children } ) {
	return createElement( TemplatesContext.Provider, { value: store }, children );
}

export function useTemplates() {
	const store = useContext( TemplatesContext );
	const state = useSyncExternalStore( store ? store.subscribe : noop, store ? store.getState : nothing );
	return store ? { state, store } : null;
}
