/**
 * Pure colour helpers for the colour picker: parse hex (3/4/6/8 digits),
 * rgb()/rgba(), hsl()/hsla() and `transparent`; convert between RGB, HSV and
 * HSL; format back to hex (8 digits when not opaque), rgb(a) or hsl(a).
 * Alpha is 0..1. Output never holds characters the PHP compiler rejects.
 */
const clamp = ( n, lo, hi ) => Math.min( hi, Math.max( lo, n ) );
const round = ( n, d = 0 ) => {
	const p = Math.pow( 10, d );
	return Math.round( n * p ) / p;
};
const hex2 = ( n ) => clamp( Math.round( n ), 0, 255 ).toString( 16 ).padStart( 2, '0' );

function parseAlpha( raw ) {
	const n = parseFloat( raw );
	if ( Number.isNaN( n ) ) {
		return null;
	}
	return clamp( String( raw ).trim().endsWith( '%' ) ? n / 100 : n, 0, 1 );
}

function hueOf( R, G, B, max, d ) {
	if ( d === 0 ) {
		return 0;
	}
	let h;
	if ( max === R ) {
		h = ( ( G - B ) / d ) % 6;
	} else if ( max === G ) {
		h = ( B - R ) / d + 2;
	} else {
		h = ( R - G ) / d + 4;
	}
	h *= 60;
	return h < 0 ? h + 360 : h;
}

export function hslToRgb( h, s, l ) {
	const sat = clamp( s, 0, 100 ) / 100;
	const lig = clamp( l, 0, 100 ) / 100;
	const hue = ( ( ( h % 360 ) + 360 ) % 360 ) / 60;
	const c = ( 1 - Math.abs( 2 * lig - 1 ) ) * sat;
	const x = c * ( 1 - Math.abs( ( hue % 2 ) - 1 ) );
	const m = lig - c / 2;
	const v = [ [ c, x, 0 ], [ x, c, 0 ], [ 0, c, x ], [ 0, x, c ], [ x, 0, c ], [ c, 0, x ] ][ Math.floor( hue ) % 6 ];
	return { r: Math.round( ( v[ 0 ] + m ) * 255 ), g: Math.round( ( v[ 1 ] + m ) * 255 ), b: Math.round( ( v[ 2 ] + m ) * 255 ) };
}

export function rgbToHsl( { r, g, b } ) {
	const R = r / 255;
	const G = g / 255;
	const B = b / 255;
	const max = Math.max( R, G, B );
	const min = Math.min( R, G, B );
	const d = max - min;
	const l = ( max + min ) / 2;
	const s = d === 0 ? 0 : d / ( 1 - Math.abs( 2 * l - 1 ) );
	return { h: round( hueOf( R, G, B, max, d ) ), s: round( s * 100 ), l: round( l * 100 ) };
}

export function rgbToHsv( { r, g, b } ) {
	const R = r / 255;
	const G = g / 255;
	const B = b / 255;
	const max = Math.max( R, G, B );
	const d = max - Math.min( R, G, B );
	return { h: hueOf( R, G, B, max, d ), s: max === 0 ? 0 : ( d / max ) * 100, v: max * 100 };
}

export function hsvToRgb( h, s, v ) {
	const S = clamp( s, 0, 100 ) / 100;
	const V = clamp( v, 0, 100 ) / 100;
	const hue = ( ( ( h % 360 ) + 360 ) % 360 ) / 60;
	const i = Math.floor( hue ) % 6;
	const f = hue - Math.floor( hue );
	const p = V * ( 1 - S );
	const q = V * ( 1 - S * f );
	const t = V * ( 1 - S * ( 1 - f ) );
	const c = [ [ V, t, p ], [ q, V, p ], [ p, V, t ], [ p, q, V ], [ t, p, V ], [ V, p, q ] ][ i ];
	return { r: Math.round( c[ 0 ] * 255 ), g: Math.round( c[ 1 ] * 255 ), b: Math.round( c[ 2 ] * 255 ) };
}

/**
 * @param {string} input CSS colour text.
 * @return {{r:number,g:number,b:number,a:number}|null} Colour, or null when this parser does not know it (named colours, var(), ...).
 */
export function parseColor( input ) {
	if ( typeof input !== 'string' ) {
		return null;
	}
	const s = input.trim().toLowerCase();
	if ( s === 'transparent' ) {
		return { r: 0, g: 0, b: 0, a: 0 };
	}
	let m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec( s );
	if ( m ) {
		let h = m[ 1 ];
		if ( h.length <= 4 ) {
			h = h.split( '' ).map( ( c ) => c + c ).join( '' );
		}
		const n = ( i ) => parseInt( h.slice( i, i + 2 ), 16 );
		return { r: n( 0 ), g: n( 2 ), b: n( 4 ), a: h.length === 8 ? round( n( 6 ) / 255, 3 ) : 1 };
	}
	m = /^(rgba?|hsla?)\(\s*([^)]*)\)$/.exec( s );
	if ( ! m ) {
		return null;
	}
	const parts = m[ 2 ].split( /[\s,/]+/ ).filter( Boolean );
	if ( parts.length < 3 || parts.length > 4 ) {
		return null;
	}
	const a = parts[ 3 ] === undefined ? 1 : parseAlpha( parts[ 3 ] );
	if ( a === null ) {
		return null;
	}
	if ( m[ 1 ].indexOf( 'rgb' ) === 0 ) {
		const ch = parts.slice( 0, 3 ).map( ( p ) => ( p.endsWith( '%' ) ? parseFloat( p ) * 2.55 : parseFloat( p ) ) );
		if ( ch.some( Number.isNaN ) ) {
			return null;
		}
		return { r: clamp( Math.round( ch[ 0 ] ), 0, 255 ), g: clamp( Math.round( ch[ 1 ] ), 0, 255 ), b: clamp( Math.round( ch[ 2 ] ), 0, 255 ), a };
	}
	const hsl = parts.slice( 0, 3 ).map( parseFloat );
	if ( hsl.some( Number.isNaN ) ) {
		return null;
	}
	return { ...hslToRgb( hsl[ 0 ], hsl[ 1 ], hsl[ 2 ] ), a };
}

export const COLOR_FORMATS = Object.freeze( [ 'hex', 'rgb', 'hsl' ] );

/**
 * @param {string} value CSS colour text.
 * @return {'hex'|'rgb'|'hsl'} The format the text is written in.
 */
export function detectFormat( value ) {
	const s = typeof value === 'string' ? value.trim().toLowerCase() : '';
	if ( s.indexOf( 'rgb' ) === 0 ) {
		return 'rgb';
	}
	return s.indexOf( 'hsl' ) === 0 ? 'hsl' : 'hex';
}

/**
 * @param {{r:number,g:number,b:number,a:number}} c      Colour.
 * @param {string}                                format Hex, rgb or hsl.
 * @param {boolean}                               opaque Leave the alpha out.
 * @return {string} CSS text. Hex gets 2 extra digits when not opaque.
 */
export function formatColor( c, format, opaque = false ) {
	const a = opaque ? 1 : round( clamp( c.a, 0, 1 ), 2 );
	if ( format === 'rgb' ) {
		return a < 1 ? 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + a + ')' : 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')';
	}
	if ( format === 'hsl' ) {
		const { h, s, l } = rgbToHsl( c );
		return a < 1 ? 'hsla(' + h + ', ' + s + '%, ' + l + '%, ' + a + ')' : 'hsl(' + h + ', ' + s + '%, ' + l + '%)';
	}
	return '#' + hex2( c.r ) + hex2( c.g ) + hex2( c.b ) + ( a < 1 ? hex2( a * 255 ) : '' );
}

export const alphaPercent = ( a ) => Math.round( clamp( a, 0, 1 ) * 100 );
