/**
 * Hub for drags that start in the editor panel (element tiles, layout
 * presets) and end on the canvas. The Canvas registers itself as the drop
 * zone; the panel reports pointer positions in client coordinates. The
 * DragGhost component shows the dragged label next to the pointer.
 */
import { createContext, useContext, useSyncExternalStore } from '@wordpress/element';

export function createDragHub() {
	let state = { drag: null, point: null, allowed: false };
	let zone = null;
	const listeners = new Set();
	const set = ( next ) => {
		state = { ...state, ...next };
		listeners.forEach( ( l ) => l() );
	};

	return {
		getState: () => state,
		subscribe( fn ) {
			listeners.add( fn );
			return () => listeners.delete( fn );
		},
		/** The canvas: { begin( drag ), move( point ) => allowed, end( point ) => bool, cancel() }. */
		setZone( z ) {
			zone = z;
			return () => {
				if ( zone === z ) {
					zone = null;
				}
			};
		},
		begin( drag, point ) {
			if ( zone ) {
				zone.begin( drag );
			}
			set( { drag, point, allowed: false } );
		},
		move( point ) {
			if ( ! state.drag ) {
				return;
			}
			set( { point, allowed: zone ? !! zone.move( point ) : false } );
		},
		end( point ) {
			if ( ! state.drag ) {
				return false;
			}
			const done = zone ? !! zone.end( point ) : false;
			set( { drag: null, point: null, allowed: false } );
			return done;
		},
		cancel() {
			if ( zone && state.drag ) {
				zone.cancel();
			}
			set( { drag: null, point: null, allowed: false } );
		},
	};
}

export const DragHubContext = createContext( null );

export const useDragHub = () => useContext( DragHubContext );

/** Current hub state ({ drag, point, allowed }), or an idle state without a hub. */
const IDLE = { drag: null, point: null, allowed: false };
const noop = () => () => {};
export function useDragState() {
	const hub = useDragHub();
	return useSyncExternalStore( hub ? hub.subscribe : noop, hub ? hub.getState : () => IDLE );
}
