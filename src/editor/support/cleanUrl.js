/**
 * One-time query arguments that must not stay in the address bar (P5):
 * after "Take over" the server redirects to the clean editor URL; if the
 * arguments are still there (a proxy dropped the redirect, an old link),
 * the app replaces the address with history.replaceState.
 */
export const ONE_TIME_ARGS = Object.freeze( [ 'take_over', '_wpnonce' ] );

/**
 * @param {string} href Current address.
 * @return {string|null} The address without the one-time arguments, or null when there are none.
 */
export function cleanEditorUrl( href ) {
	const s = String( href || '' );
	const q = s.indexOf( '?' );
	if ( q < 0 ) {
		return null;
	}
	const hashAt = s.indexOf( '#', q );
	const query = s.slice( q + 1, hashAt < 0 ? undefined : hashAt );
	const hash = hashAt < 0 ? '' : s.slice( hashAt );
	const parts = query.split( '&' ).filter( ( p ) => p !== '' );
	const keep = parts.filter( ( p ) => {
		let name = p.split( '=' )[ 0 ];
		try {
			name = decodeURIComponent( name.replace( /\+/g, ' ' ) );
		} catch ( e ) {
			// Keep the raw name.
		}
		return ! ONE_TIME_ARGS.includes( name );
	} );
	if ( keep.length === parts.length ) {
		return null;
	}
	return s.slice( 0, q ) + ( keep.length ? '?' + keep.join( '&' ) : '' ) + hash;
}

/**
 * Replace the address of `win` when it still has one-time arguments.
 *
 * @param {Object} win Window (location, history).
 * @return {boolean} Replaced.
 */
export function stripOneTimeArgs( win ) {
	const loc = win && win.location;
	const hist = win && win.history;
	if ( ! loc || ! hist || typeof hist.replaceState !== 'function' ) {
		return false;
	}
	const next = cleanEditorUrl( loc.href );
	if ( next === null ) {
		return false;
	}
	try {
		hist.replaceState( hist.state, '', next );
		return true;
	} catch ( e ) {
		return false;
	}
}
