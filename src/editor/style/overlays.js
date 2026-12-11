/**
 * Background overlays <-> the comma list stored in `backgroundImage`.
 * A layer is `url(...)` (vetted by the compiler) or `none` (an empty image
 * layer, what "+" adds first), a linear/radial gradient with two stops, or a
 * colour overlay, which is the gradient `linear-gradient(c, c)`. Anything not
 * understood is a `raw` layer and is kept verbatim.
 */
import { splitTop } from './layers';

// Mirror of Style\Compiler::SAFE_BG_URL (http(s) or site-relative, no quotes/spaces/parens).
const SAFE_URL = /^(?:(?:https?:)?\/\/[A-Za-z0-9]|\/(?!\/))[A-Za-z0-9._~:/?#@!$&*+,=%-]*$/;
const ANGLE = /^-?(\d+\.?\d*|\.\d+)deg$/i;
const STOP = /^(.*\S)\s+(-?(?:\d+\.?\d*|\.\d+))%$/;

export const isSafeUrl = ( u ) => typeof u === 'string' && u.length <= 2000 && SAFE_URL.test( u );
export const splitOverlays = ( value ) => splitTop( value, ',' );
export const joinOverlays = ( list ) => list.filter( Boolean ).join( ', ' );
export const imageLayer = ( url ) => ( url ? 'url(' + url + ')' : 'none' );
export const colorLayer = ( c ) => 'linear-gradient(' + c + ', ' + c + ')';

const num = ( n ) => String( Math.round( Number( n ) * 100 ) / 100 );
const stopText = ( color, pos, def ) => ( pos === null || pos === undefined || Number( pos ) === def ? color : color + ' ' + num( pos ) + '%' );

export function gradientLayer( { type, angle, start, end, startPos, endPos } ) {
	const s = stopText( start, startPos, 0 );
	const e = stopText( end, endPos, 100 );
	if ( type === 'radial' ) {
		return 'radial-gradient(' + s + ', ' + e + ')';
	}
	const a = Number.isFinite( Number( angle ) ) ? Number( angle ) : 180;
	return 'linear-gradient(' + a + 'deg, ' + s + ', ' + e + ')';
}

function parseStop( text ) {
	const m = STOP.exec( text );
	return m ? { color: m[ 1 ], pos: parseFloat( m[ 2 ] ) } : { color: text, pos: null };
}

/** @return {{kind:string}} kind: image | color | gradient | raw. */
export function parseOverlay( layer ) {
	const css = String( layer || '' ).trim();
	if ( css.toLowerCase() === 'none' ) {
		return { kind: 'image', url: '', css };
	}
	let m = /^url\(\s*(.*?)\s*\)$/i.exec( css );
	if ( m ) {
		return { kind: 'image', url: m[ 1 ], css };
	}
	m = /^(linear|radial)-gradient\((.*)\)$/i.exec( css );
	if ( m ) {
		const type = m[ 1 ].toLowerCase();
		const args = splitTop( m[ 2 ], ',' );
		let angle = null;
		if ( type === 'linear' && args.length && ANGLE.test( args[ 0 ] ) ) {
			angle = parseFloat( args.shift() );
		}
		if ( args.length === 2 ) {
			const a = parseStop( args[ 0 ] );
			const b = parseStop( args[ 1 ] );
			if ( type === 'linear' && angle === null && a.pos === null && b.pos === null && a.color === b.color ) {
				return { kind: 'color', color: a.color, css };
			}
			return {
				kind: 'gradient',
				type,
				angle: angle === null ? 180 : angle,
				start: a.color,
				end: b.color,
				startPos: a.pos === null ? 0 : a.pos,
				endPos: b.pos === null ? 100 : b.pos,
				css,
			};
		}
	}
	return { kind: 'raw', css };
}

/** Short name for a list row. */
export function overlayName( layer ) {
	const o = parseOverlay( layer );
	if ( o.kind === 'image' ) {
		if ( ! o.url ) {
			return 'Image';
		}
		const file = o.url.split( /[?#]/ )[ 0 ].split( '/' ).filter( Boolean ).pop();
		return file || o.url;
	}
	if ( o.kind === 'color' ) {
		return o.color;
	}
	if ( o.kind === 'gradient' ) {
		return o.type === 'radial' ? 'Radial gradient' : 'Linear gradient';
	}
	return o.css.length > 28 ? o.css.slice( 0, 27 ) + '…' : o.css;
}

/**
 * Hidden overlays live outside the CSS (advanced.layersOff['<device>:backgroundImage'] =
 * [ { i, v } ], i = position in the full list), like the other layer fields.
 *
 * @param {string[]} visible Visible layers (CSS text).
 * @param {Object[]} hidden  [ { i, v } ].
 * @return {{layer:string, off:boolean}[]} Items in editing order.
 */
export function mergeOverlays( visible, hidden ) {
	const full = visible.map( ( layer ) => ( { layer, off: false } ) );
	if ( ! Array.isArray( hidden ) ) {
		return full;
	}
	hidden
		.filter( ( h ) => h && Number.isInteger( h.i ) && typeof h.v === 'string' )
		.slice()
		.sort( ( a, b ) => a.i - b.i )
		.forEach( ( h ) => full.splice( Math.min( Math.max( h.i, 0 ), full.length ), 0, { layer: h.v, off: true } ) );
	return full;
}

/** Inverse of mergeOverlays. @return {{value:string, hidden:Object[]}} */
export function splitOverlayItems( items ) {
	const hidden = [];
	items.forEach( ( x, i ) => {
		if ( x.off ) {
			hidden.push( { i, v: x.layer } );
		}
	} );
	return { value: joinOverlays( items.filter( ( x ) => ! x.off ).map( ( x ) => x.layer ) ), hidden };
}
