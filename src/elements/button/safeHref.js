/**
 * Link safety for the button element.
 *
 * safeHref( url ) returns a URL that is safe to put in an href attribute, or
 * '' when the URL must not be used (the button is then saved without href).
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

export default safeHref;
