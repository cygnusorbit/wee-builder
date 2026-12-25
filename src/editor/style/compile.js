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

/** Interaction states: style key to selector suffix. Applied at every width, after the devices. */
const STATES = [
	[ 'hover', ':hover' ],
	[ 'focus', ':focus-visible' ],
	[ 'active', ':active' ],
];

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
	[ 'position', 'position' ],
	[ 'top', 'top' ],
	[ 'right', 'right' ],
	[ 'bottom', 'bottom' ],
	[ 'left', 'left' ],
	[ 'zIndex', 'z-index' ],
	[ 'anchorOffset', 'scroll-margin-top' ],
	[ 'height', 'height' ],
	[ 'minWidth', 'min-width' ],
	[ 'maxHeight', 'max-height' ],
	[ 'aspectRatio', 'aspect-ratio' ],
	[ 'overflow', 'overflow' ],
	[ 'objectFit', 'object-fit' ],
	[ 'objectPosition', 'object-position' ],
	[ 'gridTemplateColumns', 'grid-template-columns' ],
	[ 'gridTemplateRows', 'grid-template-rows' ],
	[ 'gridAutoRows', 'grid-auto-rows' ],
	[ 'gridAutoFlow', 'grid-auto-flow' ],
	[ 'gridColumn', 'grid-column' ],
	[ 'gridRow', 'grid-row' ],
	[ 'rowGap', 'row-gap' ],
	[ 'columnGap', 'column-gap' ],
	[ 'placeItems', 'place-items' ],
	[ 'alignContent', 'align-content' ],
	[ 'alignSelf', 'align-self' ],
	[ 'justifySelf', 'justify-self' ],
	[ 'justifyItems', 'justify-items' ],
	[ 'flexGrow', 'flex-grow' ],
	[ 'flexShrink', 'flex-shrink' ],
	[ 'flexBasis', 'flex-basis' ],
	[ 'order', 'order' ],
	[ 'opacity', 'opacity' ],
	[ 'boxShadow', 'box-shadow' ],
	[ 'textShadow', 'text-shadow' ],
	[ 'filter', 'filter' ],
	[ 'backdropFilter', 'backdrop-filter' ],
	[ 'mixBlendMode', 'mix-blend-mode' ],
	[ 'transform', 'transform' ],
	[ 'transformOrigin', 'transform-origin' ],
	[ 'perspective', 'perspective' ],
	[ 'perspectiveOrigin', 'perspective-origin' ],
	[ 'transition', 'transition' ],
	[ 'weeHover', '--wee-hover' ],
	[ 'weeNavGap', '--wee-nav-gap' ],
	[ 'weeNavCaret', '--wee-nav-caret' ],
	[ 'weeNavPad', '--wee-nav-pad' ],
	[ 'weeNavJustify', '--wee-nav-justify' ],
	[ 'weeNavLabelPad', '--wee-nav-label-pad' ],
	[ 'weeNavCaretGap', '--wee-nav-caret-gap' ],
	[ 'weeNavHover', '--wee-nav-hover' ],
	[ 'weeNavSubColor', '--wee-nav-sub-color' ],
	[ 'weeNavActive', '--wee-nav-active' ],
	[ 'weeNavSubPad', '--wee-nav-sub-pad' ],
	[ 'weeCounterWeight', '--wee-counter-weight' ],
	[ 'weeIconTone', '--wee-icon-tone' ],
	[ 'cursor', 'cursor' ],
	[ 'pointerEvents', 'pointer-events' ],
	[ 'clipPath', 'clip-path' ],
	[ 'backgroundImage', 'background-image' ],
	[ 'backgroundSize', 'background-size' ],
	[ 'backgroundPosition', 'background-position' ],
	[ 'backgroundRepeat', 'background-repeat' ],
	[ 'backgroundAttachment', 'background-attachment' ],
	[ 'backgroundClip', 'background-clip' ],
	[ 'borderTop', 'border-top' ],
	[ 'borderRight', 'border-right' ],
	[ 'borderBottom', 'border-bottom' ],
	[ 'borderLeft', 'border-left' ],
	[ 'borderTopLeftRadius', 'border-top-left-radius' ],
	[ 'borderTopRightRadius', 'border-top-right-radius' ],
	[ 'borderBottomRightRadius', 'border-bottom-right-radius' ],
	[ 'borderBottomLeftRadius', 'border-bottom-left-radius' ],
	[ 'outline', 'outline' ],
	[ 'outlineOffset', 'outline-offset' ],
	[ 'textTransform', 'text-transform' ],
	[ 'textDecoration', 'text-decoration' ],
	[ 'fontStyle', 'font-style' ],
	[ 'fontStretch', 'font-stretch' ],
	[ 'whiteSpace', 'white-space' ],
	[ 'textWrap', 'text-wrap' ],
	[ 'overflowWrap', 'overflow-wrap' ],
	[ 'listStyle', 'list-style' ],
	[ 'writingMode', 'writing-mode' ],
	[ 'webkitTextFillColor', '-webkit-text-fill-color' ],
	[ 'webkitTextStroke', '-webkit-text-stroke' ],
	[ 'wordSpacing', 'word-spacing' ],
	[ 'columns', 'column-count' ],
	[ 'direction', 'direction' ],
];

const BOX_PROPERTIES = [ 'padding', 'margin' ];

/** Properties that also need a vendor-prefixed twin (Safari). */
const PREFIXED = {
	backdropFilter: '-webkit-backdrop-filter',
	backgroundClip: '-webkit-background-clip',
};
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

/** The only url() allowed, and only inside backgroundImage (mirror of Compiler::SAFE_BG_URL). */
const SAFE_BG_URL = /^(?:(?:https?:)?\/\/[A-Za-z0-9]|\/(?!\/))[A-Za-z0-9._~:/?#@!$&*+,=%-]*$/;
const MAX_BG_URL = 2000;

/**
 * Swap every vetted url() for a placeholder so the injection checks never see it.
 *
 * @param {string} value Trimmed value.
 * @return {{value:string, urls:Object}|null} Value with placeholders, or null when it already holds one.
 */
function protectUrls( value ) {
	if ( value.toLowerCase().includes( 'wee-url-' ) ) {
		return null;
	}
	const urls = {};
	let count = 0;
	const out = value.replace( /url\(([^()]*)\)/gi, ( whole, raw ) => {
		const inner = raw.replace( /^[ \t]+|[ \t]+$/g, '' );
		if ( inner.length > MAX_BG_URL || inner.includes( '/*' ) || ! SAFE_BG_URL.test( inner ) ) {
			return whole;
		}
		const token = 'wee-url-' + count + 'x';
		count++;
		urls[ token ] = 'url(' + inner + ')';
		return token;
	} );
	return { value: out, urls };
}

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
function cleanValue( raw, key = '' ) {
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

	let urls = null;
	if ( key === 'backgroundImage' ) {
		const p = protectUrls( value );
		if ( p === null ) {
			return null;
		}
		value = p.value;
		urls = p.urls;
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

	if ( ! isBalanced( value, '(', ')' ) ) {
		return null;
	}
	if ( urls ) {
		Object.keys( urls ).forEach( ( token ) => {
			value = value.split( token ).join( urls[ token ] );
		} );
	}
	return value;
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

		const value = cleanValue( raw, key );
		if ( value !== null ) {
			out.push( cssProperty + ':' + value );
			if ( Object.prototype.hasOwnProperty.call( PREFIXED, key ) ) {
				out.push( PREFIXED[ key ] + ':' + value );
			}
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
		for ( const [ state, suffix ] of STATES ) {
			if ( ! hasOwn( weeStyle, state ) || ! isPlainObjectLike( weeStyle[ state ] ) ) {
				continue;
			}
			const stateDecls = declarations( weeStyle[ state ] );
			if ( stateDecls.length > 0 ) {
				css += selector + suffix + '{' + stateDecls.join( ';' ) + '}';
			}
		}
		// wee-patch-920: "Active slide" state.
		if ( hasOwn( weeStyle, 'slide' ) && isPlainObjectLike( weeStyle.slide ) ) {
			const slideDecls = declarations( weeStyle.slide );
			if ( slideDecls.length > 0 ) {
				css += selector + '.is-slide-active,.is-slide-active ' + selector + '{' + slideDecls.join( ';' ) + '}';
			}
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
