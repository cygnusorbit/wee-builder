/**
 * Talks to the canvas iframe (Canvas/CanvasPage.php + assets/canvas.js).
 *
 * Down: calls `iframeWindow.weeCanvas.setContent(html, css)`,
 * `setSelection(id)` and `setHover(id)` (same origin). Calls made before the
 * canvas script is ready are kept (the latest per method) and replayed on
 * `ready()` (the iframe load event or a `ready` message).
 *
 * Up: listens for `message` events on the host window whose source is the
 * iframe window, whose origin is the host origin and whose data is
 * `{ source: 'wee-canvas', type, id?, x?, y?, key?, ... }`, and passes the data to
 * `onEvent`. Anything else is ignored.
 *
 * P3 adds: configure( options ) (labels, i18n, editable types and the
 * sanitize/clipboard functions, passed by reference: same origin),
 * setSelection( id, ids ), setDropIndicator( indicator, allowed ),
 * setResizePreview( preview ), setDragging( on ) (all kept until ready like
 * the others), and the immediate calls getRects(), viewport(), scrollBy()
 * and editText( id ), which return a default when the canvas is not ready.
 * Events: toolbar, inline, dragstart, dragmove, dragend, resize.
 * P5 adds applyLink( result ) (immediate): the answer to an inline `link`
 * request ({ href, newTab } | { remove: true } | null = cancel).
 */

export const CANVAS_SOURCE = 'wee-canvas';
export const EVENT_TYPES = Object.freeze( [ 'ready', 'select', 'hover', 'contextmenu', 'keydown', 'toolbar', 'inline', 'dragstart', 'dragmove', 'dragend', 'resize', 'part' ] );
// configure first, so the replayed content already knows the labels.
const METHODS = [ 'configure', 'setContent', 'setSelection', 'setHover', 'setDropIndicator', 'setResizePreview', 'setDragging' ];

/**
 * @param {Object}   options
 * @param {Function} options.getWindow  () => the iframe's window (or null).
 * @param {Object}   options.hostWindow Window to listen on (has addEventListener).
 * @param {Function} options.onEvent    ( data ) => void.
 * @return {Object} Bridge: setContent, setSelection, setHover, ready, destroy.
 */
export function createCanvasBridge( { getWindow, hostWindow, onEvent } ) {
	const pending = {};
	let destroyed = false;

	const configured = {};

	const api = () => {
		const w = getWindow();
		const canvas = w && w.weeCanvas;
		return canvas && typeof canvas === 'object' ? canvas : null;
	};

	const call = ( method, args ) => {
		if ( destroyed ) {
			return false;
		}
		const canvas = api();
		if ( canvas && typeof canvas[ method ] === 'function' ) {
			delete pending[ method ];
			canvas[ method ]( ...args );
			return true;
		}
		pending[ method ] = args;
		return false;
	};

	const ready = () => {
		METHODS.forEach( ( method ) => {
			if ( pending[ method ] ) {
				call( method, pending[ method ] );
			}
		} );
	};

	const hostOrigin = () => ( hostWindow.location && hostWindow.location.origin ) || null;

	const onMessage = ( event ) => {
		const w = getWindow();
		const data = event && event.data;
		if (
			! w ||
			event.source !== w ||
			( hostOrigin() !== null && event.origin !== hostOrigin() ) ||
			! data ||
			typeof data !== 'object' ||
			data.source !== CANVAS_SOURCE ||
			! EVENT_TYPES.includes( data.type )
		) {
			return;
		}
		if ( data.type === 'ready' ) {
			ready();
		}
		onEvent( data );
	};

	hostWindow.addEventListener( 'message', onMessage );

	// Immediate calls with a result (nothing is kept for later).
	const now = ( method, args, fallback ) => {
		const canvas = destroyed ? null : api();
		if ( ! canvas || typeof canvas[ method ] !== 'function' ) {
			return fallback;
		}
		try {
			const out = canvas[ method ]( ...args );
			return out === undefined ? fallback : out;
		} catch ( e ) {
			return fallback;
		}
	};

	return {
		setContent: ( html, css ) => call( 'setContent', [ String( html ), String( css ) ] ),
		setSelection: ( id, ids ) => call( 'setSelection', Array.isArray( ids ) && ids.length > 1 ? [ id || null, ids ] : [ id || null ] ),
		setHover: ( id ) => call( 'setHover', [ id || null ] ),
		// wee-patch-1313: kept calls are replaced by name, so send everything configured so far.
		configure: ( options ) => call( 'configure', [ Object.assign( configured, options ) ] ),
		setDropIndicator: ( indicator, allowed ) => call( 'setDropIndicator', [ indicator || null, allowed !== false ] ),
		setResizePreview: ( preview ) => call( 'setResizePreview', [ preview || null ] ),
		setDragging: ( on ) => call( 'setDragging', [ !! on ] ),
		getRects: () => {
			const r = now( 'getRects', [], [] );
			return Array.isArray( r ) ? r : [];
		},
		viewport: () => now( 'viewport', [], null ),
		scrollBy: ( dy ) => now( 'scrollBy', [ Number( dy ) || 0 ], null ),
		editText: ( id ) => now( 'editText', [ id ], false ) === true,
		applyLink: ( result ) => now( 'applyLink', [ result && typeof result === 'object' ? result : null ], false ) === true,
		ready,
		destroy() {
			destroyed = true;
			hostWindow.removeEventListener( 'message', onMessage );
		},
	};
}
