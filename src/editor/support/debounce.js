/**
 * Debounce with cancel/flush; uses the global timers (Jest fake timers work).
 *
 * @param {Function} fn    Function.
 * @param {number}   delay Delay in ms.
 * @return {Function} Debounced function with .cancel() and .flush().
 */
export function debounce( fn, delay ) {
	let timer = null;
	let args = null;
	const run = () => {
		timer = null;
		const a = args;
		args = null;
		return fn( ...a );
	};
	const debounced = ( ...next ) => {
		args = next;
		if ( timer !== null ) {
			clearTimeout( timer );
		}
		timer = setTimeout( run, delay );
	};
	debounced.cancel = () => {
		if ( timer !== null ) {
			clearTimeout( timer );
		}
		timer = null;
		args = null;
	};
	debounced.flush = () => {
		if ( timer === null ) {
			return undefined;
		}
		clearTimeout( timer );
		return run();
	};
	debounced.pending = () => timer !== null;
	return debounced;
}
