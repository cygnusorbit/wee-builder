/**
 * Favourite library templates, kept in this browser (localStorage): ids as
 * strings ("starter-hero", "31"). Reads and writes never throw.
 */
export const FAVORITES_KEY = 'wee-builder-template-favorites';

export function readFavorites( storage ) {
	try {
		const s = storage || window.localStorage;
		const list = JSON.parse( s.getItem( FAVORITES_KEY ) || '[]' );
		return Array.isArray( list ) ? list.filter( ( v ) => typeof v === 'string' ) : [];
	} catch ( e ) {
		return [];
	}
}

/**
 * @param {string[]} list Current favourites.
 * @param {string}   id   Template id.
 * @return {string[]} The list with `id` added or removed.
 */
export function toggled( list, id ) {
	const key = String( id );
	return list.includes( key ) ? list.filter( ( v ) => v !== key ) : [ ...list, key ];
}

export function writeFavorites( list, storage ) {
	try {
		( storage || window.localStorage ).setItem( FAVORITES_KEY, JSON.stringify( list ) );
	} catch ( e ) {
		// Private mode or quota: the favourites just do not persist.
	}
}
