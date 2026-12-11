/**
 * Global styles (site-wide tokens) in the editor: cleaning, mirroring
 * WeeBuilder\Style\GlobalStyles::sanitize() in PHP, plus helpers for the
 * token values the panels apply.
 *
 * Shape: { colors: [ { slug, name, value } ], fonts: [ { slug, name, stack } ],
 *          sizes: [ { slug, name, value } ], showThemeColors: boolean }
 *
 * Parity: tests/fixtures/model/global-styles-cases.json is read by Jest
 * (model.test.js) and PHPUnit (tests/Style/GlobalStylesTest.php). Names are
 * cleaned like sanitize_text_field() for plain text (fixtures avoid
 * percent-encoded octets) and cut at 60 characters (code points).
 */
export const MAX_ITEMS = 50;

export const GENERIC_FONTS = Object.freeze( [
	'serif',
	'sans-serif',
	'monospace',
	'cursive',
	'fantasy',
	'system-ui',
	'ui-serif',
	'ui-sans-serif',
	'ui-monospace',
	'ui-rounded',
	'emoji',
	'math',
	'fangsong',
] );

const UNITS = [ 'px', 'rem', 'em', '%', 'vw', 'vh', 'vmin', 'vmax', 'ch', 'ex' ];
const SIZE_FUNCTIONS = [ 'clamp', 'min', 'max', 'calc' ];

export const LISTS = Object.freeze( {
	colors: { field: 'value', prefix: '--wee-color-' },
	fonts: { field: 'stack', prefix: '--wee-font-' },
	sizes: { field: 'value', prefix: '--wee-size-' },
} );

const isObject = ( v ) => v !== null && typeof v === 'object' && ! Array.isArray( v );

/**
 * @param {*} raw Raw slug.
 * @return {string|null} Slug or null.
 */
export function cleanSlug( raw ) {
	if ( typeof raw !== 'string' ) {
		return null;
	}
	const slug = raw.trim().toLowerCase();
	return /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test( slug ) ? slug : null;
}

/**
 * A slug made from a name ("Brand Blue" -> "brand-blue"), or ''.
 *
 * @param {string} name Name.
 * @return {string} Slug.
 */
export function slugify( name ) {
	return String( name || '' )
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' )
		.slice( 0, 40 )
		.replace( /-+$/, '' );
}

/**
 * @param {*}      raw  Raw name.
 * @param {string} slug Fallback.
 * @return {string} Plain-text name.
 */
export function cleanName( raw, slug ) {
	const text =
		typeof raw === 'string'
			? raw
					.replace( /<(script|style)[^>]*?>[\s\S]*?<\/\1>/gi, '' )
					.replace( /<[^>]*>/g, '' )
					.replace( /[\r\n\t ]+/g, ' ' )
					.trim()
			: '';
	const name = Array.from( text ).slice( 0, 60 ).join( '' );
	return name === '' ? slug : name;
}

/**
 * @param {*} raw Raw colour.
 * @return {string|null} #hex (lower case), rgb[a]() or hsl[a]() or null.
 */
export function cleanColor( raw ) {
	if ( typeof raw !== 'string' ) {
		return null;
	}
	const v = raw.trim();
	if ( /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test( v ) ) {
		return v.toLowerCase();
	}
	return /^(?:rgb|rgba|hsl|hsla)\([0-9.%,\s/deg+-]{1,60}\)$/i.test( v ) ? v : null;
}

/**
 * @param {*} raw Raw font stack.
 * @return {string|null} Canonical stack ("A, b") or null.
 */
export function cleanFontStack( raw ) {
	if ( typeof raw !== 'string' ) {
		return null;
	}
	const out = [];
	for ( const part of raw.split( ',' ) ) {
		let family = part.trim();
		if ( family.length >= 2 && ( family[ 0 ] === '"' || family[ 0 ] === "'" ) && family[ family.length - 1 ] === family[ 0 ] ) {
			family = family.slice( 1, -1 ).trim();
		}
		const lower = family.toLowerCase();
		if ( GENERIC_FONTS.includes( lower ) ) {
			family = lower;
		} else if ( ! /^[A-Za-z0-9][A-Za-z0-9 _-]{0,49}$/.test( family ) ) {
			continue;
		}
		family = family.replace( / {2,}/g, ' ' );
		if ( ! out.includes( family ) ) {
			out.push( family );
		}
		if ( out.length >= 8 ) {
			break;
		}
	}
	return out.length ? out.join( ', ' ) : null;
}

function isLength( value ) {
	const m = /^-?(?:\d+|\d*\.\d+)([a-z%]*)$/.exec( value );
	if ( ! m ) {
		return false;
	}
	return UNITS.includes( m[ 1 ] ) || ( m[ 1 ] === '' && /^-?0*\.?0*$/.test( value ) );
}

/**
 * @param {*} raw Raw size.
 * @return {string|null} Length or clamp/min/max/calc() of lengths, or null.
 */
export function cleanSize( raw ) {
	if ( typeof raw !== 'string' ) {
		return null;
	}
	// PHP \s (no Unicode spaces) is [ \t\n\v\f\r].
	const value = raw.replace( /[ \t\n\v\f\r]+/g, ' ' ).replace( /^ +| +$/g, '' ).toLowerCase();
	if ( value === '' || value.length > 100 ) {
		return null;
	}
	if ( isLength( value ) ) {
		return value;
	}
	if ( ! /^(?:clamp|min|max|calc)\(/.test( value ) || ! /^[a-z0-9.%+\-*/ ,()]+$/.test( value ) ) {
		return null;
	}
	let depth = 0;
	for ( const ch of value ) {
		if ( ch === '(' ) {
			depth++;
		} else if ( ch === ')' && --depth < 0 ) {
			return null;
		}
	}
	if ( depth !== 0 || value[ value.length - 1 ] !== ')' ) {
		return null;
	}
	const tokens = value.split( /([()+*/,]|\s-\s|\s)/ ).filter( ( t ) => t !== '' && t !== undefined );
	for ( let i = 0; i < tokens.length; i++ ) {
		const token = tokens[ i ].trim();
		if ( token === '' || [ '(', ')', '+', '*', '/', ',', '-' ].includes( token ) ) {
			continue;
		}
		if ( SIZE_FUNCTIONS.includes( token ) && tokens[ i + 1 ] === '(' ) {
			continue;
		}
		if ( ! isLength( token ) && ! /^-?(?:\d+|\d*\.\d+)$/.test( token ) ) {
			return null;
		}
	}
	return value;
}

export const TRANSFORMS = Object.freeze( [ 'none', 'uppercase', 'lowercase', 'capitalize' ] );

const plain = ( raw ) => ( typeof raw === 'string' ? raw.replace( /[ \t\n\v\f\r]+/g, ' ' ).replace( /^ +| +$/g, '' ).toLowerCase() : null );

/** @param {*} raw Weight. @return {string|null} 100..900 or null. */
export function cleanVariant( raw ) {
	const v = plain( raw );
	return v !== null && /^[1-9]00$/.test( v ) ? v : null;
}

/** @param {*} raw Unitless line height. @return {string|null} Number string or null. */
export function cleanLineHeight( raw ) {
	const v = plain( raw );
	return v !== null && /^(?:\d{1,2}(?:\.\d{1,3})?|\.\d{1,3})$/.test( v ) ? v : null;
}

/** @param {*} raw Letter spacing. @return {string|null} Length in px/em/rem or null. */
export function cleanLetterSpacing( raw ) {
	const v = plain( raw );
	return v !== null && /^-?(?:\d{1,3}(?:\.\d{1,4})?|\.\d{1,4})(?:px|em|rem)$/.test( v ) ? v : null;
}

/** @param {*} raw Text transform. @return {string|null} One of TRANSFORMS or null. */
export function cleanTransform( raw ) {
	const v = plain( raw );
	return v !== null && TRANSFORMS.includes( v ) ? v : null;
}

/** Optional typography-set fields of a font token: key -> cleaner. */
export const FONT_EXTRAS = Object.freeze( {
	backup: cleanFontStack,
	variant: cleanVariant,
	size: cleanSize,
	lineHeight: cleanLineHeight,
	letterSpacing: cleanLetterSpacing,
	transform: cleanTransform,
} );

/** Custom font file formats: key -> CSS format() name (Avada's list without the obsolete SVG). */
export const FONT_FORMATS = Object.freeze( { woff2: 'woff2', woff: 'woff', ttf: 'truetype', eot: 'embedded-opentype' } );

/**
 * @param {*} raw Raw font file URL.
 * @return {string|null} http(s) or site-absolute ASCII URL without quotes/brackets, or null.
 */
export function cleanFontUrl( raw ) {
	if ( typeof raw !== 'string' ) {
		return null;
	}
	const v = raw.trim();
	if ( v.length > 500 || ! /^(?:https?:\/\/|\/(?!\/))[\x21-\x7e]+$/i.test( v ) || /["'()\\<>;{}[\]]/.test( v ) ) {
		return null;
	}
	return v;
}

/**
 * A custom font family name: words of letters, digits, `_` and `-`, each
 * starting with a letter (so it is valid unquoted in an element's font-family).
 *
 * @param {*} raw Raw name.
 * @return {string|null} Name or null.
 */
export function cleanCustomFontName( raw ) {
	if ( typeof raw !== 'string' ) {
		return null;
	}
	const v = raw.trim().replace( / {2,}/g, ' ' );
	return v.length <= 50 && /^[A-Za-z][A-Za-z0-9_-]*(?: [A-Za-z][A-Za-z0-9_-]*)*$/.test( v ) ? v : null;
}

/**
 * Custom fonts: [ { name, weight, style, woff2?, woff?, ttf?, eot? } ], one
 * @font-face each; entries without a valid name or file are dropped.
 *
 * @param {*} list Raw list.
 * @return {Object[]} Clean list.
 */
export function cleanCustomFonts( list ) {
	if ( ! Array.isArray( list ) ) {
		return [];
	}
	const out = [];
	for ( const item of list ) {
		if ( out.length >= MAX_ITEMS ) {
			break;
		}
		if ( ! isObject( item ) ) {
			continue;
		}
		const name = cleanCustomFontName( item.name );
		if ( name === null ) {
			continue;
		}
		const entry = { name, weight: cleanVariant( item.weight ) || '400', style: item.style === 'italic' ? 'italic' : 'normal' };
		let files = 0;
		for ( const fmt of Object.keys( FONT_FORMATS ) ) {
			const url = cleanFontUrl( item[ fmt ] );
			if ( url !== null ) {
				entry[ fmt ] = url;
				files++;
			}
		}
		if ( files > 0 ) {
			out.push( entry );
		}
	}
	return out;
}

const CLEANERS = { colors: cleanColor, fonts: cleanFontStack, sizes: cleanSize };

function cleanList( list, kind ) {
	if ( ! Array.isArray( list ) ) {
		return [];
	}
	const { field } = LISTS[ kind ];
	const out = [];
	const seen = new Set();
	for ( const item of list ) {
		if ( out.length >= MAX_ITEMS ) {
			break;
		}
		if ( ! isObject( item ) ) {
			continue;
		}
		const slug = cleanSlug( item.slug );
		const value = CLEANERS[ kind ]( item[ field ] );
		if ( slug === null || value === null || seen.has( slug ) ) {
			continue;
		}
		seen.add( slug );
		const entry = { slug, name: cleanName( item.name, slug ), [ field ]: value };
		if ( kind === 'colors' && item.dark !== undefined ) {
			const dark = cleanColor( item.dark );
			if ( dark !== null ) {
				entry.dark = dark;
			}
		}
		if ( kind === 'fonts' ) {
			for ( const key of Object.keys( FONT_EXTRAS ) ) {
				if ( item[ key ] !== undefined ) {
					const extra = FONT_EXTRAS[ key ]( item[ key ] );
					if ( extra !== null ) {
						entry[ key ] = extra;
					}
				}
			}
		}
		out.push( entry );
	}
	return out;
}

/**
 * @param {*} data Raw tokens.
 * @return {Object} Clean tokens.
 */
export function sanitizeGlobalStyles( data ) {
	const d = isObject( data ) ? data : {};
	const customFonts = cleanCustomFonts( d.customFonts );
	return {
		colors: cleanList( d.colors, 'colors' ),
		fonts: cleanList( d.fonts, 'fonts' ),
		sizes: cleanList( d.sizes, 'sizes' ),
		showThemeColors: ! Object.prototype.hasOwnProperty.call( d, 'showThemeColors' ) || d.showThemeColors === true,
		...( customFonts.length ? { customFonts } : {} ),
	};
}

/**
 * The style value that applies a token: `var(--wee-color-primary)`.
 *
 * @param {string} kind 'colors' | 'fonts' | 'sizes'.
 * @param {string} slug Token slug.
 * @return {string} CSS value.
 */
export function tokenValue( kind, slug ) {
	return 'var(' + LISTS[ kind ].prefix + slug + ')';
}

/**
 * A slug not yet used in the list, from a base ("color" -> "color-2").
 *
 * @param {Object[]} list Items.
 * @param {string}   base Base slug.
 * @return {string} Free slug.
 */
export function freeSlug( list, base ) {
	const used = new Set( ( list || [] ).map( ( i ) => i.slug ) );
	const b = cleanSlug( base ) || 'item';
	if ( ! used.has( b ) ) {
		return b;
	}
	let n = 2;
	while ( used.has( b + '-' + n ) ) {
		n++;
	}
	return b + '-' + n;
}

/**
 * Normalized theme tokens from the config ({ colors, fonts, sizes }, each
 * item { slug, name, value[, color] }).
 *
 * @param {*} raw Raw theme tokens.
 * @return {Object} Theme tokens.
 */
export function normalizeTheme( raw ) {
	const t = isObject( raw ) ? raw : {};
	const list = ( l ) =>
		( Array.isArray( l ) ? l : [] )
			.filter( ( i ) => isObject( i ) && typeof i.slug === 'string' && typeof i.value === 'string' && /^var\(--wp--preset--[a-z0-9-]+\)$/.test( i.value ) )
			.map( ( i ) => ( {
				slug: i.slug,
				name: typeof i.name === 'string' ? i.name : i.slug,
				value: i.value,
				color: typeof i.color === 'string' ? i.color : '',
			} ) );
	return { colors: list( t.colors ), fonts: list( t.fonts ), sizes: list( t.sizes ) };
}
