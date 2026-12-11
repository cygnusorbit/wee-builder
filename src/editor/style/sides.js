/**
 * CSS shorthand with 1-4 lengths (border-width, border-radius) <-> four
 * values { t, r, b, l } in the CSS order (top/right/bottom/left, or
 * top-left/top-right/bottom-right/bottom-left). Anything that is not 1-4
 * plain lengths (var(), calc(), keywords) returns null so the field can
 * fall back to a text box instead of destroying it.
 */
const LENGTH = /^-?(\d+\.?\d*|\.\d+)[a-z%]*$/i;

export const EMPTY_SIDES = Object.freeze( { t: '', r: '', b: '', l: '' } );

export function parseSides( value ) {
	if ( value === undefined || value === null || value === '' ) {
		return { ...EMPTY_SIDES };
	}
	const parts = String( value ).trim().split( /\s+/ );
	if ( parts.length > 4 || parts.some( ( p ) => ! LENGTH.test( p ) ) ) {
		return null;
	}
	const [ a, b, c, d ] = parts;
	const v = { 1: [ a, a, a, a ], 2: [ a, b, a, b ], 3: [ a, b, c, b ], 4: [ a, b, c, d ] }[ parts.length ];
	return { t: v[ 0 ], r: v[ 1 ], b: v[ 2 ], l: v[ 3 ] };
}

/**
 * @param {{t:string,r:string,b:string,l:string}} s Values; '' = not set.
 * @return {string} Shortest shorthand; unset sides become 0. '' when none is set.
 */
export function joinSides( s ) {
	const raw = [ s.t, s.r, s.b, s.l ];
	if ( raw.every( ( x ) => x === '' ) ) {
		return '';
	}
	const f = raw.map( ( x ) => ( x === '' ? '0' : x ) );
	if ( f[ 0 ] === f[ 1 ] && f[ 1 ] === f[ 2 ] && f[ 2 ] === f[ 3 ] ) {
		return f[ 0 ];
	}
	if ( f[ 0 ] === f[ 2 ] && f[ 1 ] === f[ 3 ] ) {
		return f[ 0 ] + ' ' + f[ 1 ];
	}
	if ( f[ 1 ] === f[ 3 ] ) {
		return f[ 0 ] + ' ' + f[ 1 ] + ' ' + f[ 2 ];
	}
	return f.join( ' ' );
}

export const isUniform = ( s ) => s.t === s.r && s.r === s.b && s.b === s.l;
