/**
 * Field value cleaning in the editor, mirroring Model\Sanitizer::field()
 * and Model\Sanitizer::repeater() in PHP for the field types a repeater
 * item may hold: text, textarea, select, toggle, number, url, icon, color,
 * image, link (richtext is cleaned by support/richtext.js). The server
 * stays the authority; this keeps the panel's values in the same shape.
 *
 * Parity: tests/fixtures/model/repeater-cases.json is read by Jest
 * (repeater.test.js) and PHPUnit (tests/Model/RepeaterParityTest.php).
 * Known difference: text fields do not remove percent-encoded octets the
 * way sanitize_text_field() does (fixtures avoid them).
 */
import { safeHref } from '../support/safeHref';
import { hasIcon } from '../icons/lucide';

export const REPEATER_MAX = 20;
const REPEATER_HARD_MAX = 100;
const MAX_URL = 2048;
const REL_TOKENS = [ 'nofollow', 'noopener', 'noreferrer', 'sponsored', 'ugc' ];

const COLOR_PATTERNS = [
	/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,
	/^(?:rgb|rgba|hsl|hsla)\(\s*[0-9.%,\s/deg+-]{1,60}\)$/i,
	/^var\(--wee-[a-z0-9-]{1,60}\)$/,
	/^var\(--wp--preset--[a-z0-9-]{1,80}\)$/,
	/^[a-zA-Z]{3,30}$/,
];

const isObject = ( v ) => v !== null && typeof v === 'object' && ! Array.isArray( v );
const own = ( o, k ) => Object.prototype.hasOwnProperty.call( o, k );

function stripTags( text ) {
	return text.replace( /<(script|style)[^>]*?>[\s\S]*?<\/\1>/gi, '' ).replace( /<[^>]*>/g, '' );
}

/** Like sanitize_text_field(): no tags, whitespace runs to one space, trimmed. */
export function cleanText( text ) {
	return stripTags( text ).replace( /[\r\n\t ]+/g, ' ' ).trim();
}

/** Like sanitize_textarea_field(): no tags, line breaks kept, trimmed. */
export function cleanTextarea( text ) {
	return stripTags( text ).trim();
}

/**
 * @param {*} value Raw colour.
 * @return {string|null} Colour or null.
 */
export function cleanColor( value ) {
	if ( typeof value !== 'string' ) {
		return null;
	}
	const v = value.trim();
	return COLOR_PATTERNS.some( ( re ) => re.test( v ) ) ? v : null;
}

function cleanUrl( value ) {
	return value.length > MAX_URL ? '' : safeHref( value );
}

function roundHalfAway( n ) {
	return Math.sign( n ) * Math.round( Math.abs( n ) );
}

function cleanNumber( field, value, fallback ) {
	let v = value;
	// Numeric strings as PHP's is_numeric() reads them (no hex, no Infinity).
	if ( typeof v === 'string' && /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test( v.trim() ) ) {
		v = Number( v.trim() );
	}
	if ( typeof v !== 'number' || ! Number.isFinite( v ) ) {
		return fallback;
	}
	const step = own( field, 'step' ) ? field.step : 1;
	if ( Number.isInteger( step ) ) {
		v = roundHalfAway( v );
	}
	if ( typeof field.min === 'number' && v < field.min ) {
		v = field.min;
	}
	if ( typeof field.max === 'number' && v > field.max ) {
		v = field.max;
	}
	return Object.is( v, -0 ) ? 0 : v;
}

function cleanToggle( value, fallback ) {
	if ( typeof value === 'boolean' ) {
		return value;
	}
	if ( value === 1 || value === '1' || value === 'true' ) {
		return true;
	}
	if ( value === 0 || value === '0' || value === 'false' ) {
		return false;
	}
	return typeof fallback === 'boolean' ? fallback : false;
}

function optionValues( field ) {
	const options = field.options;
	if ( Array.isArray( options ) ) {
		return options.map( ( o ) => ( isObject( o ) ? String( o.value ) : String( o ) ) );
	}
	return isObject( options ) ? Object.keys( options ) : [];
}

/**
 * One value by field type; invalid values give `fallback`.
 *
 * @param {Object} field    Schema field.
 * @param {*}      value    Raw value.
 * @param {*}      fallback Default.
 * @return {*} Clean value.
 */
export function sanitizeField( field, value, fallback = null ) {
	switch ( field.type ) {
		case 'text':
		case 'dimension': // wee-patch-1440
		case 'sides':
		case 'font':
			return typeof value === 'string' ? cleanText( value ) : fallback;
		case 'textarea':
			return typeof value === 'string' ? cleanTextarea( value ) : fallback;
		case 'select': {
			const ok = ( typeof value === 'string' || Number.isInteger( value ) ) && optionValues( field ).includes( String( value ) );
			return ok ? String( value ) : fallback;
		}
		case 'toggle':
			return cleanToggle( value, fallback );
		case 'number':
			return cleanNumber( field, value, fallback );
		case 'url':
			return typeof value === 'string' ? cleanUrl( value ) : fallback;
		case 'icon':
			return hasIcon( value ) ? value : fallback;
		case 'color': {
			const c = cleanColor( value );
			return c === null ? fallback : c;
		}
		case 'image': {
			if ( ! isObject( value ) && ! Array.isArray( value ) ) {
				return fallback;
			}
			const v = isObject( value ) ? value : {};
			const id = v.id;
			let cleanId = 0;
			if ( Number.isInteger( id ) && id > 0 ) {
				cleanId = id;
			} else if ( typeof id === 'string' && /^[0-9]+$/.test( id ) ) {
				cleanId = Number( id );
			}
			return {
				id: cleanId,
				url: typeof v.url === 'string' ? cleanUrl( v.url ) : '',
				alt: typeof v.alt === 'string' ? cleanText( v.alt ) : '',
			};
		}
		case 'link': {
			if ( ! isObject( value ) && ! Array.isArray( value ) ) {
				return fallback;
			}
			const v = isObject( value ) ? value : {};
			const rel = typeof v.rel === 'string' ? v.rel.trim().toLowerCase().split( /\s+/ ) : [];
			return {
				url: typeof v.url === 'string' ? cleanUrl( v.url ) : '',
				target: v.target === '_blank' ? '_blank' : '',
				rel: rel.filter( ( t, i ) => REL_TOKENS.includes( t ) && rel.indexOf( t ) === i ).join( ' ' ),
			};
		}
		case 'repeater':
			return sanitizeRepeater( field, value, fallback );
	}
	return fallback;
}

/**
 * A repeater's item fields (nested repeaters and malformed fields removed).
 *
 * @param {Object} field Repeater field.
 * @return {Object[]} Item fields.
 */
export function itemSchema( field ) {
	return ( Array.isArray( field.item_schema ) ? field.item_schema : [] ).filter(
		( f ) => isObject( f ) && typeof f.key === 'string' && typeof f.type === 'string' && f.type !== 'repeater'
	);
}

/**
 * @param {Object} field Repeater field.
 * @return {{min: number, max: number}} Limits (0 <= min <= max <= 100).
 */
export function repeaterLimits( field ) {
	const max = Math.max( 0, Math.min( REPEATER_HARD_MAX, Number.isInteger( field.max ) ? field.max : REPEATER_MAX ) );
	const min = Number.isInteger( field.min ) ? Math.max( 0, field.min ) : 0;
	return { min: Math.min( min, max ), max };
}

/**
 * A fresh item with every field's default.
 *
 * @param {Object} field Repeater field.
 * @return {Object} Item.
 */
export function defaultItem( field ) {
	return cleanItem( itemSchema( field ), {} );
}

function cleanItem( schema, item ) {
	const out = {};
	schema.forEach( ( f ) => {
		const fallback = own( f, 'default' ) ? f.default : null;
		out[ f.key ] = own( item, f.key ) ? sanitizeField( f, item[ f.key ], fallback ) : fallback;
	} );
	return out;
}

// JSON `{}` and `[]` decode to the same empty array in PHP: both are an empty list / an empty item.
const isEmptyObject = ( v ) => isObject( v ) && Object.keys( v ).length === 0;

/**
 * A repeater value: a list of items cleaned through `item_schema`, cut at
 * `max`, padded with default items up to `min`. A value that is not a
 * list gives the default.
 *
 * @param {Object} field    Repeater field.
 * @param {*}      value    Raw value.
 * @param {*}      fallback Default.
 * @return {Object[]} Items.
 */
export function sanitizeRepeater( field, value, fallback = null ) {
	const schema = itemSchema( field );
	const { min, max } = repeaterLimits( field );
	let list = value;
	if ( isEmptyObject( list ) ) {
		list = [];
	}
	if ( ! Array.isArray( list ) ) {
		list = Array.isArray( fallback ) ? fallback : [];
	}
	const out = [];
	for ( const item of list ) {
		if ( out.length >= max ) {
			break;
		}
		if ( isObject( item ) ) {
			out.push( cleanItem( schema, item ) );
		} else if ( Array.isArray( item ) && item.length === 0 ) {
			out.push( cleanItem( schema, {} ) );
		}
	}
	while ( out.length < min ) {
		out.push( cleanItem( schema, {} ) );
	}
	return out;
}
