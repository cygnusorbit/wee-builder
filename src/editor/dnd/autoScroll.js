/**
 * Edge auto-scroll for drags inside a scrolling list (P5: the Navigator).
 *
 * edgeScrollStep() is pure: how many pixels to scroll per frame for a
 * pointer near (or past) the top or bottom edge of the scrolling box,
 * faster the closer it gets. createAutoScroller() runs it every animation
 * frame while the pointer stays in an edge zone, scrolls the element and
 * calls onScroll() after each real scroll (so the drop target is computed
 * again for the same pointer over the moved rows).
 */

export const EDGE = 40;
export const MAX_STEP = 18;

/**
 * @param {number} y      Pointer y (client coordinates).
 * @param {Object} box    { top, bottom } of the scrolling element (client).
 * @param {Object} [opts] { edge, max }.
 * @return {number} Pixels per frame: < 0 up, > 0 down, 0 none.
 */
export function edgeScrollStep( y, box, opts = {} ) {
	const top = Number( box && box.top );
	const bottom = Number( box && box.bottom );
	const py = Number( y );
	if ( ! Number.isFinite( top ) || ! Number.isFinite( bottom ) || ! Number.isFinite( py ) || bottom - top <= 0 ) {
		return 0;
	}
	const max = opts.max || MAX_STEP;
	// Small boxes get proportionally smaller edge zones (never overlapping).
	const edge = Math.min( opts.edge || EDGE, ( bottom - top ) / 4 );
	if ( py < top + edge ) {
		return -Math.min( max, Math.ceil( ( max * ( top + edge - py ) ) / edge ) );
	}
	if ( py > bottom - edge ) {
		return Math.min( max, Math.ceil( ( max * ( py - ( bottom - edge ) ) ) / edge ) );
	}
	return 0;
}

/**
 * @param {Object}   options
 * @param {Function} options.getElement () => the scrolling element (or null).
 * @param {Function} [options.onScroll]  Called after the element scrolled.
 * @param {Object}   [options.win]       Window for requestAnimationFrame (tests).
 * @return {Object} { update( point ), stop(), isRunning() }.
 */
export function createAutoScroller( { getElement, onScroll, win } ) {
	const w = win || ( typeof window !== 'undefined' ? window : null );
	const raf = w && typeof w.requestAnimationFrame === 'function' ? ( fn ) => w.requestAnimationFrame( fn ) : ( fn ) => setTimeout( fn, 16 );
	const caf = w && typeof w.cancelAnimationFrame === 'function' ? ( id ) => w.cancelAnimationFrame( id ) : ( id ) => clearTimeout( id );
	let point = null;
	let frame = null;

	const step = () => {
		const el = getElement();
		if ( ! el || ! point ) {
			return 0;
		}
		return edgeScrollStep( point.y, el.getBoundingClientRect() );
	};

	const tick = () => {
		frame = null;
		const el = getElement();
		const dy = step();
		if ( ! el || dy === 0 ) {
			return;
		}
		const before = el.scrollTop;
		el.scrollTop = before + dy;
		if ( el.scrollTop !== before && onScroll ) {
			onScroll( point );
		}
		// Keep going while in the zone and the list can still move.
		if ( el.scrollTop !== before ) {
			frame = raf( tick );
		}
	};

	return {
		update( p ) {
			point = p;
			if ( frame === null && step() !== 0 ) {
				frame = raf( tick );
			}
		},
		stop() {
			point = null;
			if ( frame !== null ) {
				caf( frame );
				frame = null;
			}
		},
		isRunning: () => frame !== null,
	};
}
