/**
 * Pointer-based drag start with a small movement threshold (Pointer
 * Events: Chrome, Edge, Firefox, Safari 13+). No HTML5 drag and drop, which
 * behaves differently in Safari and Firefox and cannot cross into the
 * canvas iframe reliably.
 *
 * startPointerDrag( event, handlers ) listens on the event's document until
 * the pointer is released: onStart( point ) once the pointer moved
 * `threshold` px, then onMove( point ), and onEnd( point ) on release or
 * onCancel() on pointercancel / Escape. A press without movement calls
 * nothing (so the element's click still works). Points are { x, y } client
 * coordinates.
 */

export const DRAG_THRESHOLD = 4;

/**
 * @param {PointerEvent} event    The pointerdown event.
 * @param {Object}       handlers { onStart, onMove, onEnd, onCancel, threshold }.
 * @return {Function|null} Stop function, or null when the press is ignored.
 */
export function startPointerDrag( event, handlers ) {
	if ( ! event || ( event.button !== undefined && event.button !== 0 ) || event.isPrimary === false ) {
		return null;
	}
	const doc = ( event.target && event.target.ownerDocument ) || document;
	const threshold = handlers.threshold ?? DRAG_THRESHOLD;
	const start = { x: event.clientX, y: event.clientY };
	let started = false;

	const point = ( e ) => ( { x: e.clientX, y: e.clientY } );

	const stop = () => {
		doc.removeEventListener( 'pointermove', onMove, true );
		doc.removeEventListener( 'pointerup', onUp, true );
		doc.removeEventListener( 'pointercancel', onCancel, true );
		doc.removeEventListener( 'keydown', onKey, true );
	};

	function onMove( e ) {
		if ( ! started ) {
			if ( Math.abs( e.clientX - start.x ) + Math.abs( e.clientY - start.y ) < threshold ) {
				return;
			}
			started = true;
			if ( handlers.onStart ) {
				handlers.onStart( start, e );
			}
		}
		e.preventDefault();
		if ( handlers.onMove ) {
			handlers.onMove( point( e ), e );
		}
	}

	function onUp( e ) {
		stop();
		if ( started && handlers.onEnd ) {
			handlers.onEnd( point( e ), e );
		}
	}

	function onCancel() {
		stop();
		if ( started && handlers.onCancel ) {
			handlers.onCancel();
		}
	}

	function onKey( e ) {
		if ( e.key === 'Escape' && started ) {
			e.preventDefault();
			e.stopPropagation();
			onCancel();
		}
	}

	doc.addEventListener( 'pointermove', onMove, true );
	doc.addEventListener( 'pointerup', onUp, true );
	doc.addEventListener( 'pointercancel', onCancel, true );
	doc.addEventListener( 'keydown', onKey, true );
	return stop;
}

/**
 * Whether the last pointer gesture on an element was a drag, so its click
 * should be ignored: call markDragged( el ) in onEnd, wasDragged( el ) in
 * onClick (it resets the mark).
 */
const dragged = new WeakSet();
export const markDragged = ( el ) => el && dragged.add( el );
export function wasDragged( el ) {
	const was = !! el && dragged.has( el );
	if ( was ) {
		dragged.delete( el );
	}
	return was;
}
