/**
 * CSS length helpers for style fields: "16px" <-> { number: '16', unit: 'px' }.
 */
export const UNITS = Object.freeze( [ 'px', 'em', 'rem', '%', 'vh', 'vw' ] );

const LENGTH = /^(-?\d*\.?\d+)([a-z%]*)$/i;

/**
 * @param {*}        value Stored value.
 * @param {string[]} units Allowed units.
 * @return {{number: string, unit: string}} Parts ('' number when not a length).
 */
export function splitLength( value, units = UNITS ) {
	const m = typeof value === 'string' || typeof value === 'number' ? LENGTH.exec( String( value ).trim() ) : null;
	if ( ! m ) {
		return { number: '', unit: units[ 0 ] };
	}
	const unit = m[ 2 ].toLowerCase();
	return { number: m[ 1 ], unit: units.includes( unit ) ? unit : m[ 2 ] === '' ? '' : units[ 0 ] };
}

/**
 * @param {string} number Number text.
 * @param {string} unit   Unit ('' for unitless).
 * @return {string} CSS value or '' when number is empty or invalid.
 */
export function joinLength( number, unit ) {
	const text = String( number ).trim();
	if ( text === '' || ! Number.isFinite( Number( text ) ) ) {
		return '';
	}
	return String( Number( text ) ) + ( unit || '' );
}
