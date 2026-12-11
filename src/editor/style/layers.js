/**
 * Pure parse/serialize helpers for the layered style controls (box shadow,
 * text shadow, filter, transform, transition). The stored value stays the CSS
 * string the PHP compiler already accepts; layers are only an editing view.
 * Anything not understood is kept verbatim as a `raw` layer so no value is
 * ever lost on a round trip.
 */

const NUM = /^-?(\d+\.?\d*|\.\d+)$/;
const LEN = /^-?(\d+\.?\d*|\.\d+)(px|em|rem)?$/;

/** Split on `sep` outside parentheses. */
export function splitTop( str, sep ) {
	const out = [];
	let depth = 0;
	let cur = '';
	const s = String( str || '' );
	for ( let i = 0; i < s.length; i++ ) {
		const c = s[ i ];
		if ( c === '(' ) {
			depth++;
		} else if ( c === ')' ) {
			depth = Math.max( 0, depth - 1 );
		}
		const hit = sep === ' ' ? /\s/.test( c ) : c === sep;
		if ( hit && depth === 0 ) {
			if ( cur.trim() ) {
				out.push( cur.trim() );
			}
			cur = '';
		} else {
			cur += c;
		}
	}
	if ( cur.trim() ) {
		out.push( cur.trim() );
	}
	return out;
}

const n = ( v ) => {
	const x = parseFloat( v );
	return Number.isFinite( x ) ? x : 0;
};
const px = ( v ) => n( v ) + 'px';
const isColor = ( t ) => /^(#|rgb|hsl|var\(|color-mix|currentcolor|transparent)/i.test( t ) || ( /^[a-z]+$/i.test( t ) && t !== 'inset' );

/* ---------- shadows ---------- */
function parseShadowLayer( s, text ) {
	const tokens = splitTop( s, ' ' );
	let inset = false;
	let color = '';
	const lens = [];
	for ( const t of tokens ) {
		if ( t.toLowerCase() === 'inset' ) {
			inset = true;
		} else if ( LEN.test( t ) ) {
			lens.push( n( t ) );
		} else if ( isColor( t ) ) {
			color = t;
		} else {
			return { raw: s };
		}
	}
	if ( lens.length < 2 || lens.length > ( text ? 3 : 4 ) ) {
		return { raw: s };
	}
	return { inset, x: lens[ 0 ], y: lens[ 1 ], blur: lens[ 2 ] || 0, spread: lens[ 3 ] || 0, color: color || 'rgba(0,0,0,.25)' };
}
const shadowString = ( l, text ) =>
	l.raw !== undefined
		? l.raw
		: [ ! text && l.inset ? 'inset' : '', px( l.x ), px( l.y ), px( l.blur ), text ? '' : px( l.spread ), l.color || 'rgba(0,0,0,.25)' ].filter( Boolean ).join( ' ' );

/* ---------- function lists (filter / transform) ---------- */
function fnParts( s ) {
	const m = /^([a-zA-Z0-9]+)\((.*)\)$/.exec( s.trim() );
	return m ? { name: m[ 1 ], args: splitTop( m[ 2 ], ',' ) } : null;
}

export const FILTER_FNS = [
	{ fn: 'blur', label: 'Blur', field: 'Radius', unit: 'px', min: 0, max: 100, def: 0 },
	{ fn: 'brightness', label: 'Brightness', field: 'Amount', unit: '%', min: 0, max: 300, def: 100 },
	{ fn: 'contrast', label: 'Contrast', field: 'Amount', unit: '%', min: 0, max: 300, def: 100 },
	{ fn: 'saturate', label: 'Saturate', field: 'Amount', unit: '%', min: 0, max: 300, def: 100 },
	{ fn: 'hue-rotate', label: 'Hue Rotate', field: 'Angle', unit: 'deg', min: 0, max: 360, def: 0 },
	{ fn: 'grayscale', label: 'Grayscale', field: 'Amount', unit: '%', min: 0, max: 100, def: 0 },
	{ fn: 'invert', label: 'Invert', field: 'Amount', unit: '%', min: 0, max: 100, def: 0 },
	{ fn: 'sepia', label: 'Sepia', field: 'Amount', unit: '%', min: 0, max: 100, def: 0 },
];
function parseFilterLayer( s ) {
	const p = fnParts( s );
	const def = p && FILTER_FNS.find( ( f ) => f.fn === p.name );
	if ( ! def || p.args.length !== 1 || ! NUM.test( p.args[ 0 ].replace( /(px|%|deg)$/, '' ) ) ) {
		return { raw: s };
	}
	return { fn: def.fn, value: n( p.args[ 0 ] ) };
}
const filterString = ( l ) => {
	if ( l.raw !== undefined ) {
		return l.raw;
	}
	const def = FILTER_FNS.find( ( f ) => f.fn === l.fn ) || FILTER_FNS[ 0 ];
	return def.fn + '(' + n( l.value ) + def.unit + ')';
};

export const TRANSFORM_FNS = [
	{ fn: 'translate', label: 'Move', keys: [ [ 'x', 'X', 'px' ], [ 'y', 'Y', 'px' ], [ 'z', 'Z', 'px' ] ], def: { x: 0, y: 0, z: 0 } },
	{ fn: 'scale', label: 'Scale', keys: [ [ 'x', 'X', '' ], [ 'y', 'Y', '' ], [ 'z', 'Z', '' ] ], def: { x: 1, y: 1, z: 1 } },
	{ fn: 'rotate', label: 'Rotate', keys: [ [ 'x', 'X', 'deg' ], [ 'y', 'Y', 'deg' ], [ 'z', 'Z', 'deg' ] ], def: { x: 0, y: 0, z: 0 } },
	{ fn: 'skew', label: 'Skew', keys: [ [ 'x', 'X', 'deg' ], [ 'y', 'Y', 'deg' ] ], def: { x: 0, y: 0 } },
];
const ROT_AXIS = /^rotate([XYZ])\(/;
function parseTransformLayer( s ) {
	if ( ROT_AXIS.test( s.trim() ) ) {
		const out = { fn: 'rotate', x: 0, y: 0, z: 0 };
		for ( const tok of splitTop( s, ' ' ) ) {
			const q = fnParts( tok );
			if ( ! q || q.args.length !== 1 || ! ROT_AXIS.test( tok ) || ! NUM.test( q.args[ 0 ].replace( /deg$/, '' ) ) ) {
				return { raw: s };
			}
			out[ q.name.slice( -1 ).toLowerCase() ] = n( q.args[ 0 ] );
		}
		return out;
	}
	const p = fnParts( s );
	if ( ! p ) {
		return { raw: s };
	}
	const strip = ( v ) => n( String( v ).replace( /(px|deg|%)$/, '' ) );
	const ok = p.args.every( ( a ) => NUM.test( a.replace( /(px|deg)$/, '' ) ) );
	if ( ! ok ) {
		return { raw: s };
	}
	const a = p.args.map( strip );
	switch ( p.name ) {
		case 'translate': return { fn: 'translate', x: a[ 0 ], y: a[ 1 ] || 0, z: 0 };
		case 'translate3d': return a.length === 3 ? { fn: 'translate', x: a[ 0 ], y: a[ 1 ], z: a[ 2 ] } : { raw: s };
		case 'scale3d': return a.length === 3 ? { fn: 'scale', x: a[ 0 ], y: a[ 1 ], z: a[ 2 ] } : { raw: s };
		case 'translateX': return { fn: 'translate', x: a[ 0 ], y: 0, z: 0 };
		case 'translateY': return { fn: 'translate', x: 0, y: a[ 0 ], z: 0 };
		case 'scale': return { fn: 'scale', x: a[ 0 ], y: a.length > 1 ? a[ 1 ] : a[ 0 ], z: 1 };
		case 'scaleX': return { fn: 'scale', x: a[ 0 ], y: 1, z: 1 };
		case 'scaleY': return { fn: 'scale', x: 1, y: a[ 0 ], z: 1 };
		case 'rotate': return { fn: 'rotate', x: 0, y: 0, z: a[ 0 ] };
		case 'skew': return { fn: 'skew', x: a[ 0 ], y: a[ 1 ] || 0 };
		case 'skewX': return { fn: 'skew', x: a[ 0 ], y: 0 };
		case 'skewY': return { fn: 'skew', x: 0, y: a[ 0 ] };
		default: return { raw: s };
	}
}
const transformString = ( l ) => {
	if ( l.raw !== undefined ) {
		return l.raw;
	}
	switch ( l.fn ) {
		case 'translate':
			return n( l.z ) ? 'translate3d(' + n( l.x ) + 'px, ' + n( l.y ) + 'px, ' + n( l.z ) + 'px)' : 'translate(' + n( l.x ) + 'px, ' + n( l.y ) + 'px)';
		case 'scale':
			return l.z !== undefined && n( l.z ) !== 1 ? 'scale3d(' + n( l.x ) + ', ' + n( l.y ) + ', ' + n( l.z ) + ')' : 'scale(' + n( l.x ) + ', ' + n( l.y ) + ')';
		case 'rotate':
			return n( l.x ) || n( l.y ) ? 'rotateX(' + n( l.x ) + 'deg) rotateY(' + n( l.y ) + 'deg) rotateZ(' + n( l.z ) + 'deg)' : 'rotate(' + n( l.z ) + 'deg)';
		case 'skew': return 'skew(' + n( l.x ) + 'deg, ' + n( l.y ) + 'deg)';
		default: return '';
	}
};

/* ---------- transition ---------- */
export const EASINGS = [ 'ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out' ];
export const TRANSITION_PROPS = [ 'all', 'opacity', 'transform', 'background-color', 'color', 'border-color', 'box-shadow', 'filter', 'margin', 'padding', 'width', 'height' ];
export const transitionLabel = ( v ) => ( v === 'all' ? 'All properties' : String( v ).replace( /-/g, ' ' ).replace( /^./, ( c ) => c.toUpperCase() ) );
const TIME = /^(\d+\.?\d*|\.\d+)(ms|s)$/;
const ms = ( t ) => ( t.endsWith( 'ms' ) ? n( t ) : Math.round( n( t ) * 1000 ) );
function parseTransitionLayer( s ) {
	const tokens = splitTop( s, ' ' );
	const times = tokens.filter( ( t ) => TIME.test( t ) );
	const rest = tokens.filter( ( t ) => ! TIME.test( t ) );
	const easing = rest.find( ( t ) => EASINGS.includes( t ) );
	const prop = rest.filter( ( t ) => t !== easing );
	if ( prop.length > 1 || times.length > 2 || ( rest.length > 2 ) || ( easing === undefined && rest.some( ( t ) => /\(/.test( t ) ) ) ) {
		return { raw: s };
	}
	return { property: prop[ 0 ] || 'all', duration: times[ 0 ] ? ms( times[ 0 ] ) : 0, easing: easing || 'ease', delay: times[ 1 ] ? ms( times[ 1 ] ) : 0 };
}
const transitionString = ( l ) =>
	l.raw !== undefined ? l.raw : [ l.property || 'all', n( l.duration ) + 'ms', l.easing || 'ease', n( l.delay ) + 'ms' ].join( ' ' );

/* ---------- kinds ---------- */
export const LAYER_KINDS = {
	boxShadow: {
		sep: ',',
		parse: ( s ) => parseShadowLayer( s, false ),
		serialize: ( l ) => shadowString( l, false ),
		blank: () => ( { inset: false, x: 0, y: 0, blur: 10, spread: 0, color: 'rgba(0, 0, 0, 1)' } ),
		summary: ( l ) => ( l.raw !== undefined ? l.raw : ( l.inset ? 'Inset: ' : 'Outset: ' ) + [ l.x, l.y, l.blur, l.spread ].map( ( v ) => v + 'px' ).join( ' ' ) ),
	},
	textShadow: {
		sep: ',',
		parse: ( s ) => parseShadowLayer( s, true ),
		serialize: ( l ) => shadowString( l, true ),
		blank: () => ( { x: 0, y: 2, blur: 4, color: 'rgba(0,0,0,.3)' } ),
		summary: ( l ) => ( l.raw !== undefined ? l.raw : [ l.x, l.y, l.blur ].join( ' ' ) ),
	},
	filter: {
		sep: ' ',
		parse: parseFilterLayer,
		serialize: filterString,
		blank: () => ( { fn: 'blur', value: 0 } ),
		summary: ( l ) => {
			if ( l.raw !== undefined ) {
				return l.raw;
			}
			const d = FILTER_FNS.find( ( f ) => f.fn === l.fn );
			return ( d ? d.label : l.fn ) + ': ' + l.value + ( d ? d.unit : '' );
		},
	},
	transform: {
		sep: ' ',
		group: groupRotations,
		parse: parseTransformLayer,
		serialize: transformString,
		blank: () => ( { fn: 'translate', x: 0, y: 0, z: 0 } ),
		summary: ( l ) => {
			if ( l.raw !== undefined ) {
				return l.raw;
			}
			const d = TRANSFORM_FNS.find( ( f ) => f.fn === l.fn ) || TRANSFORM_FNS[ 0 ];
			return d.label + ': ' + d.keys.map( ( [ k, , u ] ) => n( l[ k ] ) + u ).join( ', ' );
		},
	},
	transition: {
		sep: ',',
		parse: parseTransitionLayer,
		serialize: transitionString,
		blank: () => ( { property: 'all', duration: 200, easing: 'ease', delay: 0 } ),
		summary: ( l ) => ( l.raw !== undefined ? l.raw : transitionLabel( l.property ) + ': ' + l.duration + 'ms' ),
	},
};

export function parseLayers( kind, value ) {
	const k = LAYER_KINDS[ kind ];
	if ( ! k || typeof value !== 'string' || ! value.trim() || value.trim() === 'none' ) {
		return [];
	}
	const tokens = splitTop( value, k.sep );
	return ( k.group ? k.group( tokens ) : tokens ).map( k.parse );
}

/** rotateX() rotateY() rotateZ() written side by side are one editable Rotate layer. */
function groupRotations( tokens ) {
	const out = [];
	tokens.forEach( ( t ) => {
		const axis = ROT_AXIS.exec( t );
		const prev = out[ out.length - 1 ];
		if ( axis && prev && ROT_AXIS.test( prev ) && ! prev.includes( 'rotate' + axis[ 1 ] + '(' ) ) {
			out[ out.length - 1 ] = prev + ' ' + t;
		} else {
			out.push( t );
		}
	} );
	return out;
}

export function serializeLayers( kind, layers ) {
	const k = LAYER_KINDS[ kind ];
	if ( ! k || ! layers.length ) {
		return '';
	}
	return layers.map( k.serialize ).filter( Boolean ).join( k.sep === ',' ? ', ' : ' ' );
}

/**
 * Hidden ("eye off") layers are kept outside the CSS string, as
 * `advanced.layersOff['<device>:<prop>'] = [ { i, v } ]` (i = position in the full
 * list, v = the layer as CSS text). The CSS value only holds the visible layers,
 * so the compiler and the front end never see a hidden one.
 *
 * @param {string}   kind    Layer kind.
 * @param {Object[]} visible Parsed visible layers.
 * @param {Object[]} hidden  [ { i, v } ] hidden layers.
 * @return {Object[]} [ { layer, off } ] in editing order.
 */
export function mergeLayers( kind, visible, hidden ) {
	const k = LAYER_KINDS[ kind ];
	const full = visible.map( ( layer ) => ( { layer, off: false } ) );
	if ( ! k || ! Array.isArray( hidden ) ) {
		return full;
	}
	hidden
		.filter( ( h ) => h && Number.isInteger( h.i ) && typeof h.v === 'string' )
		.slice()
		.sort( ( a, b ) => a.i - b.i )
		.forEach( ( h ) => full.splice( Math.min( Math.max( h.i, 0 ), full.length ), 0, { layer: k.parse( h.v ), off: true } ) );
	return full;
}

/**
 * Inverse of mergeLayers.
 *
 * @param {string}   kind  Layer kind.
 * @param {Object[]} items [ { layer, off } ].
 * @return {{value:string, hidden:Object[]}} CSS of the visible layers + hidden list.
 */
export function splitLayers( kind, items ) {
	const k = LAYER_KINDS[ kind ];
	const hidden = [];
	items.forEach( ( x, i ) => {
		if ( x.off && k ) {
			hidden.push( { i, v: k.serialize( x.layer ) } );
		}
	} );
	return { value: serializeLayers( kind, items.filter( ( x ) => ! x.off ).map( ( x ) => x.layer ) ), hidden };
}
