/**
 * Node ids `n_<8 hex>`, made from an injectable random source so tests are
 * deterministic.
 */
import { randomId } from '../model/layoutPresets';

export const ID_PATTERN = /^n_[0-9a-f]{8}$/;

/**
 * An id factory that never returns an id for which `taken( id )` is true.
 *
 * @param {Function} [rng]   () => string id candidate (default: crypto based).
 * @param {Function} [taken] ( id ) => boolean.
 * @return {Function} () => id.
 */
export function createIdFactory( rng = randomId, taken = () => false ) {
	return () => {
		for ( let i = 0; i < 1000; i++ ) {
			const id = String( rng() );
			if ( ID_PATTERN.test( id ) && ! taken( id ) ) {
				return id;
			}
		}
		throw new Error( 'Could not make a unique node id' );
	};
}

/**
 * A deterministic rng for tests: n_00000001, n_00000002, ...
 *
 * @param {number} [start] First number.
 * @return {Function} rng.
 */
export function sequenceRng( start = 1 ) {
	let n = start;
	return () => 'n_' + ( n++ ).toString( 16 ).padStart( 8, '0' );
}
