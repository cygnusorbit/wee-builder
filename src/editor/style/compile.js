/**
 * Style compiler (JavaScript mirror of src/Style/Compiler.php).
 *
 * Pure module: no WordPress imports, no DOM. It must match the PHP compiler
 * byte for byte; both are held in lockstep by the shared fixtures in
 * tests/fixtures/style and tests/fixtures/style-hide (see the README there).
 * Change a rule in one place and you must change the fixtures and the other
 * implementation in the same commit.
 *
 * Contract: never throws, whatever it is given.
 *
 * Known, accepted difference from PHP: JSON cannot tell 5.0 or 1e2 from 5 once
 * parsed by JavaScript, so such numbers are accepted here as integers.
 * Fixtures never contain them.
 */

/** Max-width breakpoints in pixels. */
export const BREAKPOINTS = { tablet: 1024, mobile: 767 };

const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

/** Whitelist: camelCase key to CSS property. The order is the output order. */
const PROPERTIES = [
	[ 'padding', 'padding' ],
	[ 'margin', 'margin' ],
	[ 'gap', 'gap' ],
	[ 'color', 'color' ],
	[ 'backgroundColor', 'background-color' ],
	[ 'fontFamily', 'font-family' ],
	[ 'fontSize', 'font-size' ],
	[ 'fontWeight', 'font-weight' ],
	[ 'lineHeight', 'line-height' ],
	[ 'letterSpacing', 'letter-spacing' ],
	[ 'textAlign', 'text-align' ],
	[ 'borderWidth', 'border-width' ],
	[ 'borderStyle', 'border-style' ],
	[ 'borderColor', 'border-color' ],
	[ 'borderRadius', 'border-radius' ],
	[ 'width', 'width' ],
	[ 'maxWidth', 'max-width' ],
	[ 'minHeight', 'min-height' ],
	[ 'display', 'display' ],
	[ 'flexDirection', 'flex-direction' ],
	[ 'flexWrap', 'flex-wrap' ],
	[ 'justifyContent', 'justify-content' ],
	[ 'alignItems', 'align-items' ],
];

const BOX_PROPERTIES = [ 'padding', 'margin' ];
const SIDES = [ 'top', 'right', 'bottom', 'left' ];

/** Substrings that make a value unsafe (exact match). */
const FORBIDDEN_CHARS = [
	';',
	'{',
	'}',
	'<',
	'>',
	'\\',
	'/*',
	'"',
	"'",
	'[',
	']',
];

/** Substrings that make a value unsafe (ASCII case-insensitive). */
const FORBIDDEN_WORDS = [ 'url(', 'expression(', '@import' ];

/** ASCII only, plain space only (never `\s`); no `m` flag, so `$` is the true end. */
const SELECTOR_PATTERN = /^[A-Za-z0-9_\-.#:>, [\]="'()*+~]+$/;

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

const hasOwn = ( object, key ) =>
	Object.prototype.hasOwnProperty.call( object, key );

/** A non-null, non-array object (arrays never carry the named keys we read). */
const isPlainObjectLike = ( value ) =>
	typeof value === 'object' && value !== null && ! Array.isArray( value );

/** Trim ASCII whitespace (space, tab, LF, VT, FF, CR) from both ends. */
function trimAscii( value ) {
	let start = 0;
	let end = value.length;
	const isWs = ( code ) =>
		code === 0x20 || ( code >= 0x09 && code <= 0x0d );
	while ( start < end && isWs( value.charCodeAt( start ) ) ) {
		start++;
	}
	while ( end > start && isWs( value.charCodeAt( end - 1 ) ) ) {
		end--;
	}
	return value.slice( start, end );
}

/** Lowercase A-Z only. */
function lowerAscii( value ) {
	return value.replace( /[A-Z]/g, ( c ) =>
		String.fromCharCode( c.charCodeAt( 0 ) + 32 )
	);
}

/** True when parens never close before opening and all are closed. */
function isBalanced( value, open, close ) {
	let depth = 0;
	for ( let i = 0; i < value.length; i++ ) {
		const char = value[ i ];
		if ( char === open ) {
			depth++;
		} else if ( char === close ) {
			depth--;
			if ( depth < 0 ) {
				return false;
			}
		}
	}
	return depth === 0;
}

function count( value, char ) {
	let n = 0;
	for ( let i = 0; i < value.length; i++ ) {
		if ( value[ i ] === char ) {
			n++;
		}
	}
	return n;
}

function isSafeSelector( selector ) {
	return (
		typeof selector === 'string' &&
		/[^ ]/.test( selector ) &&
		SELECTOR_PATTERN.test( selector ) &&
		count( selector, '"' ) % 2 === 0 &&
		count( selector, "'" ) % 2 === 0 &&
		isBalanced( selector, '(', ')' ) &&
		isBalanced( selector, '[', ']' )
	);
}

/**
 * Cast a scalar to a trimmed string and validate it, or return null.
 * Only strings and safe integers (not -0) are accepted.
 */
function cleanValue( raw ) {
	let value;
	if ( typeof raw === 'number' ) {
		if ( ! Number.isSafeInteger( raw ) || Object.is( raw, -0 ) ) {
			return null;
		}
		value = String( raw );
	} else if ( typeof raw === 'string' ) {
		value = raw;
	} else {
		return null;
	}

	value = trimAscii( value );

	if ( value === '' || CONTROL_CHARS.test( value ) ) {
		return null;
	}

	for ( const needle of FORBIDDEN_CHARS ) {
		if ( value.includes( needle ) ) {
			return null;
		}
	}

	const lower = lowerAscii( value );
	for ( const needle of FORBIDDEN_WORDS ) {
		if ( lower.includes( needle ) ) {
			return null;
		}
	}

	return isBalanced( value, '(', ')' ) ? value : null;
}

function boxDeclarations( cssProperty, box ) {
	const sides = [];
	for ( const side of SIDES ) {
		if ( ! hasOwn( box, side ) ) {
			continue;
		}
		const value = cleanValue( box[ side ] );
		if ( value !== null ) {
			sides.push( [ side, value ] );
		}
	}

	if ( sides.length === SIDES.length ) {
		return [ cssProperty + ':' + sides.map( ( s ) => s[ 1 ] ).join( ' ' ) ];
	}

	return sides.map( ( [ side, value ] ) => cssProperty + '-' + side + ':' + value );
}

function declarations( props ) {
	const out = [];
	for ( const [ key, cssProperty ] of PROPERTIES ) {
		if ( ! hasOwn( props, key ) ) {
			continue;
		}
		const raw = props[ key ];

		if ( typeof raw === 'object' && raw !== null ) {
			if ( isPlainObjectLike( raw ) && BOX_PROPERTIES.includes( key ) ) {
				out.push( ...boxDeclarations( cssProperty, raw ) );
			}
			continue;
		}

		const value = cleanValue( raw );
		if ( value !== null ) {
			out.push( cssProperty + ':' + value );
		}
	}
	return out;
}

function wrap( device, rule ) {
	if ( device === 'desktop' ) {
		return rule;
	}
	return '@media (max-width:' + BREAKPOINTS[ device ] + 'px){' + rule + '}';
}

/**
 * Compile a weeStyle attribute value to CSS for one selector.
 *
 * @param {string}  selector CSS selector.
 * @param {unknown} weeStyle Raw `weeStyle` attribute value.
 * @return {string} Minified CSS, or '' when nothing is valid.
 */
export function compileStyle( selector, weeStyle ) {
	try {
		if ( ! isPlainObjectLike( weeStyle ) || ! isSafeSelector( selector ) ) {
			return '';
		}

		let css = '';
		for ( const device of DEVICES ) {
			if ( ! hasOwn( weeStyle, device ) ) {
				continue;
			}
			const props = weeStyle[ device ];
			if ( ! isPlainObjectLike( props ) ) {
				continue;
			}
			const decls = declarations( props );
			if ( decls.length === 0 ) {
				continue;
			}
			css += wrap( device, selector + '{' + decls.join( ';' ) + '}' );
		}
		return css;
	} catch ( e ) {
		return '';
	}
}

/**
 * CSS that hides a selector on the given devices.
 *
 * @param {string}   selector CSS selector.
 * @param {string[]} devices  Device names; unknown or non-string names are ignored.
 * @return {string} Minified CSS.
 */
export function hideStyle( selector, devices ) {
	try {
		if ( ! Array.isArray( devices ) || ! isSafeSelector( selector ) ) {
			return '';
		}

		const rule = selector + '{display:none}';
		const queries = {
			desktop: '(min-width:' + ( BREAKPOINTS.tablet + 1 ) + 'px)',
			tablet:
				'(min-width:' +
				( BREAKPOINTS.mobile + 1 ) +
				'px) and (max-width:' +
				BREAKPOINTS.tablet +
				'px)',
			mobile: '(max-width:' + BREAKPOINTS.mobile + 'px)',
		};

		let css = '';
		for ( const device of DEVICES ) {
			if ( devices.includes( device ) ) {
				css += '@media ' + queries[ device ] + '{' + rule + '}';
			}
		}
		return css;
	} catch ( e ) {
		return '';
	}
}
