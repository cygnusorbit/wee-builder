/**
 * Layout presets for the editor: twin of src/Model/LayoutPresets.php.
 * Both copies are checked against tests/fixtures/layout/presets.json.
 */

const RAW = [
	[ '1_1', [ '1_1' ] ],
	[ '1_2-1_2', [ '1_2', '1_2' ] ],
	[ '1_3-1_3-1_3', [ '1_3', '1_3', '1_3' ] ],
	[ '1_4-1_4-1_4-1_4', [ '1_4', '1_4', '1_4', '1_4' ] ],
	[ '2_3-1_3', [ '2_3', '1_3' ] ],
	[ '1_3-2_3', [ '1_3', '2_3' ] ],
	[ '1_4-1_2-1_4', [ '1_4', '1_2', '1_4' ] ],
	[ '1_5-1_5-1_5-1_5-1_5', [ '1_5', '1_5', '1_5', '1_5', '1_5' ] ],
	[ '1_4-3_4', [ '1_4', '3_4' ] ],
	[ '3_4-1_4', [ '3_4', '1_4' ] ],
];

/**
 * Presets in panel order: { key, label, columns }.
 */
export const PRESETS = Object.freeze(
	RAW.map( ( [ key, columns ] ) =>
		Object.freeze( {
			key,
			label: columns.map( ( f ) => f.replace( '_', '/' ) ).join( ' + ' ),
			columns: Object.freeze( [ ...columns ] ),
		} )
	)
);

/**
 * A random node id `n_<8 hex>`.
 *
 * @return {string} Id.
 */
export function randomId() {
	const bytes = new Uint8Array( 4 );
	const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
	if ( cryptoApi && typeof cryptoApi.getRandomValues === 'function' ) {
		cryptoApi.getRandomValues( bytes );
	} else {
		for ( let i = 0; i < bytes.length; i++ ) {
			bytes[ i ] = Math.floor( Math.random() * 256 );
		}
	}
	return 'n_' + Array.from( bytes, ( b ) => b.toString( 16 ).padStart( 2, '0' ) ).join( '' );
}

/**
 * Fractions of a preset, or null.
 *
 * @param {string} key Preset key.
 * @return {string[]|null} Fractions.
 */
export function presetColumns( key ) {
	const preset = PRESETS.find( ( p ) => p.key === key );
	return preset ? [ ...preset.columns ] : null;
}

/**
 * A new container node with empty columns, or null for an unknown key.
 * Same shape as LayoutPresets::build() in PHP.
 *
 * @param {string}   key    Preset key.
 * @param {Function} makeId Returns a new id per call (default random).
 * @return {Object|null} Container node.
 */
export function buildPreset( key, makeId = randomId ) {
	const columns = presetColumns( key );
	if ( ! columns ) {
		return null;
	}
	const advanced = () => ( { hideOn: [], cssId: '', cssClass: '' } );
	return {
		id: String( makeId() ),
		type: 'container',
		content: {},
		style: {},
		advanced: advanced(),
		children: columns.map( ( width ) => ( {
			id: String( makeId() ),
			type: 'column',
			content: { width },
			style: {},
			advanced: advanced(),
			children: [],
		} ) ),
	};
}
