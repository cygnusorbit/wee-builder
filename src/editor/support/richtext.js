/**
 * Sanitisers for inline text editing (and paste):
 *
 * - sanitizeRichText( html ): the Text element's rich text. Same allow-list
 *   as the server (Model\Sanitizer::RICHTEXT_TAGS): a[href|rel|target], b,
 *   br, em, i, span[class], strong, u. Other elements are unwrapped (their
 *   text stays), except script/style-like elements, whose content is
 *   dropped; comments are dropped; href must pass richtextHref() (safeHref()
 *   plus WordPress's protocol filter, never a cut-down remainder) or it is
 *   removed. Attributes are written in name order and `<br>` has no slash,
 *   the canonical form of tests/fixtures/model/richtext-cases.json (shared
 *   with PHPUnit RichtextParityTest). Parsing uses an inert DOMParser
 *   document: nothing loads or runs.
 * - plainText( text ): headings and button labels, like the server's
 *   sanitize_text_field(): no tags, whitespace runs (and no-break spaces
 *   left by contenteditable) become one space, trimmed.
 * - escapeText( text ): text as HTML (for pasting plain text as rich text).
 */
import { richtextHref } from './safeHref';

export const RICHTEXT_TAGS = Object.freeze( {
	a: [ 'href', 'rel', 'target' ],
	b: [],
	br: [],
	em: [],
	i: [],
	s: [],
	span: [ 'class', 'style' ],
	strong: [],
	sub: [],
	sup: [],
	u: [],
} );

const DROP_CONTENT = [ 'script', 'style', 'template', 'noscript', 'iframe', 'object', 'embed', 'textarea', 'title', 'xmp', 'noembed', 'noframes', 'svg', 'math' ];

const has = ( map, key ) => Object.prototype.hasOwnProperty.call( map, key );

function parse( html, doc ) {
	const view = doc.defaultView || ( typeof window !== 'undefined' ? window : null );
	if ( view && typeof view.DOMParser === 'function' ) {
		return new view.DOMParser().parseFromString( '<!DOCTYPE html><html><body>' + html, 'text/html' ).body;
	}
	const inert = doc.implementation.createHTMLDocument( '' );
	inert.body.innerHTML = html;
	return inert.body;
}

// wee-patch-1304: a hex text colour; wee-patch-1311: and the toolbar's font settings. Nothing else.
const STYLE_VALUES = {
	color: /^#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})$/i,
	'font-family': /^(?:var\(--wee-font-[a-z0-9-]+\)|[a-z0-9 ,_-]{1,200})$/i,
	'font-size': /^(?:\d+|\d*\.\d+)(?:px|em|rem|%)$/i,
	'font-weight': /^(?:[1-9]00|normal|bold)$/i,
	'line-height': /^(?:\d+|\d*\.\d+)(?:px|em|rem|%)?$/i,
	'letter-spacing': /^-?(?:\d+|\d*\.\d+)(?:px|em|rem)$/i,
};

function spanStyle( style ) {
	const kept = [];
	String( style )
		.split( ';' )
		.forEach( ( declaration ) => {
			const at = declaration.indexOf( ':' );
			const name = declaration.slice( 0, Math.max( 0, at ) ).trim().toLowerCase();
			const value = declaration.slice( at + 1 ).trim();
			if ( at > 0 && has( STYLE_VALUES, name ) && STYLE_VALUES[ name ].test( value ) ) {
				kept.push( name + ':' + value );
			}
		} );
	return kept.join( ';' );
}

function copyInto( from, to, doc ) {
	Array.prototype.forEach.call( from.childNodes, ( node ) => {
		if ( node.nodeType === 3 ) {
			to.appendChild( doc.createTextNode( node.data ) );
			return;
		}
		if ( node.nodeType !== 1 ) {
			return;
		}
		const tag = node.nodeName.toLowerCase();
		if ( DROP_CONTENT.includes( tag ) ) {
			return;
		}
		if ( ! has( RICHTEXT_TAGS, tag ) ) {
			copyInto( node, to, doc );
			return;
		}
		const clean = doc.createElement( tag );
		RICHTEXT_TAGS[ tag ].forEach( ( name ) => {
			if ( ! node.hasAttribute( name ) ) {
				return;
			}
			let value = node.getAttribute( name );
			if ( name === 'href' ) {
				value = richtextHref( value );
				if ( ! value ) {
					return;
				}
			}
			if ( name === 'style' ) {
				value = spanStyle( value );
				if ( ! value ) {
					return;
				}
			}
			clean.setAttribute( name, value );
		} );
		if ( tag !== 'br' ) {
			copyInto( node, clean, doc );
		}
		to.appendChild( clean );
	} );
}

/**
 * @param {*}        html  Raw HTML.
 * @param {Document} [doc] Document used to build the output (default global).
 * @return {string} Clean HTML.
 */
export function sanitizeRichText( html, doc ) {
	const d = doc || document;
	if ( html === null || html === undefined || html === '' ) {
		return '';
	}
	const out = d.createElement( 'div' );
	copyInto( parse( String( html ), d ), out, d );
	return out.innerHTML;
}

/**
 * @param {*} text Raw text.
 * @return {string} One-line plain text.
 */
export function plainText( text ) {
	return String( text === null || text === undefined ? '' : text )
		.replace( /[\s ]+/g, ' ' )
		.trim();
}

/**
 * @param {*} text Text.
 * @return {string} HTML-escaped text (line breaks become <br>).
 */
export function escapeText( text ) {
	return String( text === null || text === undefined ? '' : text )
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' )
		.replace( /\r\n?|\n/g, '<br>' );
}
