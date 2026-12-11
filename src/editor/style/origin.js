/**
 * transform-origin ("50% 50% 0px"), perspective ("800px") and perspective-origin
 * ("50% 50%") <-> numbers for the Transform settings popover. Unparseable
 * values (calc(), var(), odd units) return null so the popover can show the
 * raw text instead of destroying them.
 */
const WORD = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };
const PCT = /^(-?\d+\.?\d*|-?\.\d+)%$/;
const PX = /^(-?\d+\.?\d*|-?\.\d+)(px)?$/;

const tokens = ( v ) => String( v ).trim().split( /\s+/ ).filter( Boolean );

function percent( t ) {
	if ( Object.prototype.hasOwnProperty.call( WORD, t ) ) {
		return WORD[ t ];
	}
	const m = PCT.exec( t );
	return m ? parseFloat( m[ 1 ] ) : null;
}

/** @return {{x:(number|''),y:(number|''),z:(number|'')}|null} */
export function parseOrigin( value, withZ = true ) {
	if ( value === undefined || value === null || String( value ).trim() === '' ) {
		return { x: '', y: '', z: '' };
	}
	const t = tokens( value );
	if ( t.length < 1 || t.length > ( withZ ? 3 : 2 ) ) {
		return null;
	}
	const x = percent( t[ 0 ] );
	const y = t.length > 1 ? percent( t[ 1 ] ) : 50;
	const zm = t.length > 2 ? PX.exec( t[ 2 ] ) : null;
	if ( x === null || y === null || ( t.length > 2 && ! zm ) ) {
		return null;
	}
	return { x, y, z: zm ? parseFloat( zm[ 1 ] ) : '' };
}

/** Blank parts fall back to the CSS defaults (50% 50% 0px). */
export function originString( { x, y, z }, withZ = true ) {
	const num = ( v, d ) => ( v === '' || v === undefined || ! Number.isFinite( Number( v ) ) ? d : Number( v ) );
	const base = num( x, 50 ) + '% ' + num( y, 50 ) + '%';
	return withZ ? base + ' ' + num( z, 0 ) + 'px' : base;
}

/** @return {number|''|null} px length, '' when empty, null when not a plain length. */
export function parsePerspective( value ) {
	if ( value === undefined || value === null || String( value ).trim() === '' ) {
		return '';
	}
	const m = PX.exec( String( value ).trim() );
	return m ? parseFloat( m[ 1 ] ) : null;
}

export const perspectiveString = ( n ) => ( n === '' || ! Number.isFinite( Number( n ) ) ? '' : Number( n ) + 'px' );
