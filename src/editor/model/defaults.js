/**
 * "Save as default" and "modified" detection (wee-patch-1180).
 *
 * An element type may have a saved default (element.savedDefault =
 * { content, style, advanced }, from the site option). The baseline of a node
 * is that default over the element's built-in defaults. A section is
 * "modified" when its settings differ from the baseline. The CSS ID is
 * never part of it (it is unique per element).
 */

const isObj = ( v ) => !! v && typeof v === 'object' && ! Array.isArray( v );
const has = ( o, k ) => Object.prototype.hasOwnProperty.call( o, k );
const clone = ( v ) => ( v === undefined ? undefined : JSON.parse( JSON.stringify( v ) ) );

/** Advanced keys that belong to General / Settings or are per element. */
const GENERAL_ADVANCED = [ 'cssClass', 'hideOn', 'dynamic', 'railShow', 'railLabel' ];
const IGNORED_ADVANCED = [ 'cssId' ];

function trim( v ) {
	if ( Array.isArray( v ) ) {
		return v.length ? v.map( trim ) : undefined;
	}
	if ( isObj( v ) ) {
		const out = {};
		Object.keys( v )
			.sort()
			.forEach( ( k ) => {
				const t = trim( v[ k ] );
				if ( t !== undefined ) {
					out[ k ] = t;
				}
			} );
		return Object.keys( out ).length ? out : undefined;
	}
	return v === '' || v === null || v === undefined || v === false ? undefined : v;
}

/** Same value, ignoring empty, false, null and key order. */
export function same( a, b ) {
	return JSON.stringify( trim( a ) ?? null ) === JSON.stringify( trim( b ) ?? null );
}

/** The baseline of an element type: saved default over built-in defaults. */
export function baselineOf( element ) {
	const s = element && isObj( element.savedDefault ) ? element.savedDefault : null;
	return {
		content: { ...( ( element && element.defaults ) || {} ), ...( s && isObj( s.content ) ? s.content : {} ) },
		style: s && isObj( s.style ) ? s.style : {},
		advanced: s && isObj( s.advanced ) ? s.advanced : {},
	};
}

/** What Save as default stores for a node (deep copy, no CSS ID). */
export function snapshotOf( node, element ) {
	const advanced = { ...( node.advanced || {} ) };
	IGNORED_ADVANCED.forEach( ( k ) => delete advanced[ k ] );
	return clone( {
		content: { ...( ( element && element.defaults ) || {} ), ...( node.content || {} ) },
		style: node.style || {},
		advanced,
	} );
}

export function contentValue( node, element, key ) {
	return has( node.content || {}, key ) ? node.content[ key ] : ( element.defaults || {} )[ key ];
}

/** Does a content field differ from the baseline? */
export function fieldChanged( node, element, field ) {
	return ! same( contentValue( node, element, field.key ), baselineOf( element ).content[ field.key ] );
}

/** Do these advanced keys differ from the baseline? */
export function advancedChanged( node, element, keys ) {
	const base = baselineOf( element ).advanced;
	const adv = node.advanced || {};
	return keys.some( ( k ) => ! same( adv[ k ], base[ k ] ) );
}

/** Do the effects (fx) fields differ from the baseline? */
export function fxChanged( node, element, keys ) {
	const base = baselineOf( element ).advanced.fx;
	const fx = ( node.advanced && node.advanced.fx ) || {};
	return keys.some( ( k ) => ! same( fx[ k ], isObj( base ) ? base[ k ] : undefined ) );
}

/** A style key belongs to a field when it is the field's key or starts with it (font, overlay and transform extras). */
export function styleKeyMatcher( fieldKeys ) {
	return ( k ) => fieldKeys.some( ( f ) => k === f || k.indexOf( f ) === 0 );
}

/** Do style values (every device and state) whose key passes `match` differ from the baseline? */
export function styleChanged( node, element, match ) {
	const base = baselineOf( element ).style;
	const own = node.style || {};
	const scopes = new Set( [ ...Object.keys( own ), ...Object.keys( base ) ] );
	for ( const scope of scopes ) {
		const a = isObj( own[ scope ] ) ? own[ scope ] : {};
		const b = isObj( base[ scope ] ) ? base[ scope ] : {};
		for ( const k of new Set( [ ...Object.keys( a ), ...Object.keys( b ) ] ) ) {
			if ( ( ! match || match( k ) ) && ! same( a[ k ], b[ k ] ) ) {
				return true;
			}
		}
	}
	return false;
}

const schemaFields = ( element, tab ) => ( element.schema || [] ).filter( ( f ) => ( f.tab || 'content' ) === tab );

/** Is anything on a settings tab modified? tab: content | style | advanced. */
export function tabModified( node, element, tab ) {
	if ( ! node || ! element ) {
		return false;
	}
	if ( tab === 'content' ) {
		return schemaFields( element, 'content' ).some( ( f ) => fieldChanged( node, element, f ) ) || advancedChanged( node, element, GENERAL_ADVANCED );
	}
	if ( tab === 'style' ) {
		return styleChanged( node, element, null ) || schemaFields( element, 'style' ).some( ( f ) => fieldChanged( node, element, f ) );
	}
	const adv = node.advanced || {};
	const base = baselineOf( element ).advanced;
	const skip = [ ...GENERAL_ADVANCED, ...IGNORED_ADVANCED ];
	const keys = new Set( [ ...Object.keys( adv ), ...Object.keys( base ) ] );
	for ( const k of keys ) {
		if ( ! skip.includes( k ) && ! same( adv[ k ], base[ k ] ) ) {
			return true;
		}
	}
	return schemaFields( element, 'advanced' ).some( ( f ) => fieldChanged( node, element, f ) );
}

/** Is anything modified (the Save as default button has something to save)? */
export function isModified( node, element ) {
	return [ 'content', 'style', 'advanced' ].some( ( t ) => tabModified( node, element, t ) );
}
