/**
 * Link safety for the editor (button links, rich text links, image URLs).
 * The server applies the same rules in PHP: WeeBuilder\Support\SafeUrl.
 *
 * safeHref( url ) returns a URL that is safe to put in an href attribute, or
 * '' when the URL must not be used.
 *
 * Allowed: http:, https:, mailto:, tel:, and anything with no scheme at all
 * (paths starting with / # ? ./ ../, and bare relative words like "contact").
 * Every other scheme (javascript:, data:, vbscript:, file:, blob:, ...) is
 * rejected, including when it is hidden with:
 *   - upper/lower case mixes, leading spaces or control characters,
 *   - tabs, newlines, NUL or other control/invisible characters inside the scheme,
 *   - HTML entities (&#106; &#x6A; &Tab; &colon; ...), with or without ';',
 *   - percent encoding (%6A, %3A), also encoded several times over,
 *   - full-width or other compatibility forms (NFKC folding).
 * The check is deliberately stricter than a browser: when in doubt it rejects.
 */

const ALLOWED_SCHEMES = [ 'http', 'https', 'mailto', 'tel' ];

// Most layers of encoding that are peeled off before giving up (and rejecting).
const MAX_ROUNDS = 8;

// Control characters (the output of safeHref never contains these).
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;

// Everything a browser may ignore or that is invisible: removed anywhere in
// the string before the scheme is looked for.
const IGNORABLE = /[\u0000-\u0020\u007f-\u00a0\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\u3164\ufeff\uffa0]/g;

const NAMED_ENTITIES = {
	tab: '\t',
	newline: '\n',
	colon: ':',
	sol: '/',
	bsol: '\\',
	lpar: '(',
	rpar: ')',
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	period: '.',
	comma: ',',
	semi: ';',
	num: '#',
	percnt: '%',
	equals: '=',
	quest: '?',
	excl: '!',
	lowbar: '_',
	commat: '@',
	plus: '+',
	hyphen: '-',
	dash: '-',
	nbsp: '\u00a0',
	shy: '\u00ad',
};

function fromCodePoint( code ) {
	if ( ! Number.isFinite( code ) || code < 0 || code > 0x10ffff ) {
		return '';
	}
	try {
		return String.fromCodePoint( code );
	} catch ( e ) {
		return '';
	}
}

/**
 * Decodes numeric and a small set of named HTML entities. The trailing
 * semicolon is optional (browsers accept that for numeric references).
 *
 * @param {string} text Input.
 * @return {string} Decoded text.
 */
function decodeEntities( text ) {
	return text
		.replace( /&#x([0-9a-f]+);?/gi, ( m, hex ) =>
			fromCodePoint( parseInt( hex, 16 ) )
		)
		.replace( /&#(\d+);?/g, ( m, dec ) =>
			fromCodePoint( parseInt( dec, 10 ) )
		)
		.replace( /&([a-z]+);?/gi, ( m, name ) => {
			const key = name.toLowerCase();
			return Object.prototype.hasOwnProperty.call( NAMED_ENTITIES, key )
				? NAMED_ENTITIES[ key ]
				: m;
		} );
}

/**
 * Decodes %XX sequences one byte at a time (never throws, unlike
 * decodeURIComponent on malformed input).
 *
 * @param {string} text Input.
 * @return {string} Decoded text.
 */
function decodePercent( text ) {
	return text.replace( /%([0-9a-f]{2})/gi, ( m, hex ) =>
		String.fromCharCode( parseInt( hex, 16 ) )
	);
}

function fold( text ) {
	let out = decodePercent( decodeEntities( text ) );
	if ( typeof out.normalize === 'function' ) {
		out = out.normalize( 'NFKC' );
	}
	return out.replace( IGNORABLE, '' );
}

/**
 * The scheme of a URL as a browser would see it after every layer of
 * obfuscation is removed: lower case, or '' for a URL without a scheme.
 * Returns null when the URL is still changing after MAX_ROUNDS (rejected).
 *
 * @param {string} url Raw URL.
 * @return {string|null} Scheme, '' or null.
 */
function schemeOf( url ) {
	let current = url;
	for ( let round = 0; round < MAX_ROUNDS; round++ ) {
		const next = fold( current );
		if ( next === current ) {
			const match = /^([a-z][a-z0-9+.-]*):/i.exec( current );
			return match ? match[ 1 ].toLowerCase() : '';
		}
		current = next;
	}
	return null;
}

/**
 * @param {*} url Raw value of the url attribute.
 * @return {string} A URL that is safe for an href attribute, or ''.
 */
export function safeHref( url ) {
	if ( typeof url !== 'string' ) {
		return '';
	}

	const cleaned = url.replace( CONTROL, '' ).trim();
	if ( cleaned === '' ) {
		return '';
	}

	const scheme = schemeOf( url );
	if ( scheme === null ) {
		return '';
	}
	if ( scheme !== '' && ! ALLOWED_SCHEMES.includes( scheme ) ) {
		return '';
	}

	return cleaned;
}

const KSES_SCHEME_SPACE = /[ \t\n\u000b\f\r]/g;
const KSES_NULLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g;
const PHP_TRIM = /^[ \t\n\r\u0000\u000b]+|[ \t\n\r\u0000\u000b]+$/g;

function ksesNoNull( text ) {
	return text.replace( KSES_NULLS, '' ).replace( /\\+0+/g, '' );
}

function ksesScheme( scheme ) {
	const byte = ( n ) => String.fromCharCode( n & 255 );
	return ksesNoNull(
		scheme
			.replace( /&#([0-9]+);/g, ( m, dec ) => byte( parseInt( dec.slice( -8 ), 10 ) ) )
			.replace( /&#[Xx]([0-9A-Fa-f]+);/g, ( m, hex ) => byte( parseInt( hex.slice( -2 ), 16 ) ) )
			.replace( KSES_SCHEME_SPACE, '' )
	).replace( /[A-Z]/g, ( c ) => c.toLowerCase() );
}

/**
 * Port of WordPress's wp_kses_bad_protocol() with the allowed schemes (the
 * filter wp_kses() runs on every href). Returns the value WordPress keeps,
 * or null when it would cut a disallowed scheme off and keep the rest.
 * Same algorithm as WeeBuilder\Support\SafeUrl::kses_protocol().
 *
 * @param {string} value URL.
 * @return {string|null} Kept value, or null.
 */
export function ksesProtocol( value ) {
	let content = ksesNoNull( String( value ) );
	if ( content.startsWith( 'https://' ) || content.startsWith( 'http://' ) ) {
		return content;
	}
	for ( let round = 0; round < 6; round++ ) {
		const previous = content;
		content = content.replace( /(&#0*58(?![;0-9])|&#x0*3a(?![;a-f0-9]))/gi, '$1;' );
		const match = /:|&#0*58;|&#x0*3a;|&colon;/i.exec( content );
		if ( match ) {
			const before = content.slice( 0, match.index );
			const after = content.slice( match.index + match[ 0 ].length );
			if ( ! before.includes( '/?' ) ) {
				const scheme = ksesScheme( before );
				if ( ! ALLOWED_SCHEMES.includes( scheme ) ) {
					return null;
				}
				content = scheme + ':' + after.replace( PHP_TRIM, '' );
			}
		}
		if ( content === previous ) {
			return content;
		}
	}
	return null;
}

/**
 * A safe href for rich text (links inside the Text element), or '' when the
 * link must lose its href: safeHref() first, then WordPress's protocol
 * filter is simulated; a URL it would cut down to a remainder
 * (`/a:b` -> `b`, `ht%74ps://x` -> `//x`) is rejected instead.
 * Same as WeeBuilder\Support\SafeUrl::richtext_href().
 *
 * @param {*} url Raw value.
 * @return {string} URL or ''.
 */
export function richtextHref( url ) {
	const clean = safeHref( url );
	if ( clean === '' ) {
		return '';
	}
	const kept = ksesProtocol( clean );
	return kept === null || safeHref( kept ) === '' ? '' : kept;
}

export default safeHref;
