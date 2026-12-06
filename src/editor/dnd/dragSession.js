/**
 * One drag-and-drop gesture, shared by the canvas (panel tiles, presets and
 * the canvas drag handle) and the Navigator: every pointer move computes the
 * target with the pure model/dropTarget.js, reports the indicator, and the
 * end turns the last target into one store action (dragAction).
 */
import { dropTarget } from '../model/dropTarget';
import { placementFor } from '../model/placement';
import { insert, insertPreset, move, moveMany } from '../store/actions';

/**
 * The store action for a drop, or null.
 *
 * @param {Object|null} target     dropTarget() result.
 * @param {Object}      dragged    { types, ids, isNew, preset, rootOnly }.
 * @param {Object}      elementMap type -> element.
 * @return {Object|null} Action.
 */
export function dragAction( target, dragged, elementMap ) {
	if ( ! target || ! dragged ) {
		return null;
	}
	if ( dragged.preset ) {
		return target.parentId === null ? insertPreset( dragged.preset, target.index ) : null;
	}
	if ( dragged.isNew ) {
		const type = dragged.types[ 0 ];
		if ( target.wrap ) {
			const wrapped = placementFor( { version: 1, root: [] }, null, elementMap, type );
			return wrapped ? insert( null, target.index, wrapped.node ) : null;
		}
		return insert( target.parentId, target.index, type );
	}
	const ids = Array.isArray( dragged.ids ) ? dragged.ids : [];
	if ( ids.length === 1 ) {
		return move( ids[ 0 ], target.parentId, target.index );
	}
	return ids.length ? moveMany( ids, target.parentId, target.index ) : null;
}

/**
 * @param {Object}   options
 * @param {Function} options.getTree     () => tree.
 * @param {Function} options.getRects    () => [{ id, x, y, w, h }].
 * @param {Object}   options.elementMap  type -> element.
 * @param {Object}   options.dragged     What is dragged.
 * @param {string}   [options.axis]      Forced axis ('y' in the Navigator).
 * @param {Function} [options.onIndicator] ( indicator|null, allowed ) => void.
 * @return {Object} Session: move( point ), end( dispatch ), cancel(), target().
 */
export function createDragSession( { getTree, getRects, elementMap, dragged, axis, onIndicator } ) {
	let target = null;
	let rects = null;
	const report = onIndicator || ( () => {} );

	return {
		/** Rects are read once per gesture; call refresh() after scrolling. */
		refresh() {
			rects = null;
		},
		move( point ) {
			if ( ! rects ) {
				rects = getRects() || [];
			}
			target = point ? dropTarget( getTree(), rects, point, dragged, elementMap, axis ? { axis } : {} ) : null;
			if ( target && ! dragAction( target, dragged, elementMap ) ) {
				target = null;
			}
			report( target ? target.indicator : null, !! target );
			return target;
		},
		/** Leave the drop area: nothing is targeted. */
		leave() {
			target = null;
			report( null, false );
		},
		/**
		 * @param {Function} dispatch Store dispatch.
		 * @return {Object|null} The dispatched action.
		 */
		end( dispatch ) {
			const action = dragAction( target, dragged, elementMap );
			target = null;
			report( null, true );
			if ( action ) {
				dispatch( action );
			}
			return action;
		},
		cancel() {
			target = null;
			report( null, true );
		},
		target: () => target,
	};
}
