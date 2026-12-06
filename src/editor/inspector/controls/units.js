/**
 * Pure helpers shared by the inspector controls (no WordPress imports).
 */

/** Box sides in CSS order. */
export const SIDES = [ 'top', 'right', 'bottom', 'left' ];

const BARE_NUMBER = /^-?(?:\d+\.?\d*|\.\d+)$/;

/**
 * Turn a bare number ('16', '1.5', '-2') into a pixel length ('16px'). The
 * compiler needs strings with units, so controls call this when a field loses
 * focus. '0', values that already have a unit, keywords and everything else
 * are returned trimmed and otherwise unchanged.
 *
 * @param {*} value Raw field text.
 * @return {string} Normalised text.
 */
export function normaliseLength( value ) {
	if ( typeof value !== 'string' && typeof value !== 'number' ) {
		return '';
	}
	const text = String( value ).trim().replace( /^(-?\d+)\.$/, '$1' );
	if ( BARE_NUMBER.test( text ) && Number( text ) !== 0 ) {
		return text + 'px';
	}
	if ( BARE_NUMBER.test( text ) ) {
		return '0';
	}
	return text;
}

function sideText( value ) {
	if ( typeof value === 'string' ) {
		return value.trim();
	}
	if ( typeof value === 'number' && Number.isFinite( value ) ) {
		return String( value );
	}
	return '';
}

/**
 * Read a stored padding/margin value as { top, right, bottom, left } strings
 * (missing sides are absent). Accepts the box object and simple one to four
 * token shorthand strings; anything with a function call is not parsed.
 *
 * @param {*} value Stored value.
 * @return {Object} Sides that have a value.
 */
export function parseBox( value ) {
	const out = {};
	if ( typeof value === 'string' ) {
		const parts = value.trim().split( /\s+/ ).filter( Boolean );
		if ( parts.length === 0 || parts.length > 4 || value.includes( '(' ) ) {
			return out;
		}
		const top = parts[ 0 ];
		const right = parts[ 1 ] ?? top;
		const bottom = parts[ 2 ] ?? top;
		const left = parts[ 3 ] ?? right;
		return { top, right, bottom, left };
	}
	if ( value && typeof value === 'object' && ! Array.isArray( value ) ) {
		for ( const side of SIDES ) {
			if (
				Object.prototype.hasOwnProperty.call( value, side ) &&
				sideText( value[ side ] ) !== ''
			) {
				out[ side ] = sideText( value[ side ] );
			}
		}
	}
	return out;
}

/**
 * True when no side is set, or all four sides are set to the same value.
 *
 * @param {Object} box Result of parseBox().
 * @return {boolean} Whether the sides can be shown as linked.
 */
export function isUniformBox( box ) {
	const present = SIDES.filter( ( side ) => box[ side ] !== undefined );
	if ( present.length === 0 ) {
		return true;
	}
	return (
		present.length === SIDES.length &&
		SIDES.every( ( side ) => box[ side ] === box.top )
	);
}

/**
 * Drop empty sides. Returns null when nothing is left.
 *
 * @param {Object} box Sides, possibly with empty strings.
 * @return {Object|null} Box with only non-empty trimmed sides, or null.
 */
export function cleanBox( box ) {
	const out = {};
	for ( const side of SIDES ) {
		const text = sideText( box[ side ] );
		if ( text !== '' ) {
			out[ side ] = text;
		}
	}
	return Object.keys( out ).length > 0 ? out : null;
}

/**
 * Strip everything except A-Z a-z 0-9 _ - (same rule as the PHP side).
 *
 * @param {*} value Raw text.
 * @return {string} Safe id.
 */
export function sanitizeCssId( value ) {
	return typeof value === 'string' ? value.replace( /[^A-Za-z0-9_-]/g, '' ) : '';
}

/**
 * Value to store while the user is typing a length. A pure number becomes
 * pixels ('16' -> '16px', '1.' -> '1px', '0' -> '0'); anything else (units,
 * keywords, partial input like '16p' or '-') is returned untouched, so the
 * stored value is only ever unitless when the user typed something odd.
 *
 * @param {*} text Raw field text.
 * @return {string} Text to store.
 */
export function lengthOnChange( text ) {
	if ( typeof text !== 'string' ) {
		return '';
	}
	const trimmed = text.trim();
	if ( /^-?(?:\d+\.?\d*|\.\d+)$/.test( trimmed ) ) {
		const number = trimmed.replace( /\.$/, '' );
		return Number( number ) === 0 ? '0' : number + 'px';
	}
	return text;
}

/**
 * Remove characters the style compiler rejects (; { } < > [ ] " ' \ and
 * control characters, plus comment openers) so a stored value always compiles.
 *
 * @param {*} text Raw field text.
 * @return {string} Text without those characters.
 */
export function stripUnsafeChars( text ) {
	if ( typeof text !== 'string' ) {
		return '';
	}
	return text
		.replace( /[;{}<>[\]"'\\\u0000-\u001F\u007F]/g, '' )
		.replace( /\/\*/g, '' );
}
