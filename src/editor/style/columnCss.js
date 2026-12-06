/**
 * Column layout CSS for the editor canvas: byte-for-byte mirror of
 * src/Style/ColumnCss.php. The canonical rules are in that file's class
 * comment; tests/fixtures/layout/column-css.json holds both in lockstep.
 */

export const WIDTHS = Object.freeze( [
	'1_1', '1_2', '1_3', '2_3', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_6', '5_6',
] );

export const DEFAULT_GAP = 20;
export const MAX_GAP = 120;
export const MAX_SPACING = 200;

const BREAKPOINTS = Object.freeze( { tablet: 1024, mobile: 767 } );
const SELECTOR_PATTERN = /^\.[A-Za-z][A-Za-z0-9_-]*$/;

function isObject( value ) {
	return value !== null && typeof value === 'object';
}

function own( spec, key ) {
	return Object.prototype.hasOwnProperty.call( spec, key ) ? spec[ key ] : undefined;
}

function int( value, min, max, fallback ) {
	if ( typeof value !== 'number' || ! Number.isSafeInteger( value ) ) {
		return fallback;
	}
	// `+ 0` turns -0 into 0 (PHP has no negative zero integer).
	return Math.max( min, Math.min( max, value ) ) + 0;
}

/**
 * A width key from WIDTHS, or the fallback.
 *
 * @param {*}      value    Raw value.
 * @param {string} fallback Fallback.
 * @return {string} Width key.
 */
export function width( value, fallback ) {
	return typeof value === 'string' && WIDTHS.includes( value ) ? value : fallback;
}

/**
 * flex-basis for a width key and gap.
 *
 * @param {string} key Width key from WIDTHS.
 * @param {number} gap Gap in px.
 * @return {string} CSS length.
 */
export function basis( key, gap ) {
	const [ n, d ] = key.split( '_' ).map( Number );
	if ( n === d ) {
		return '100%';
	}
	if ( gap === 0 ) {
		return `calc(100% * ${ n } / ${ d })`;
	}
	return `calc(100% * ${ n } / ${ d } - ${ gap }px * ${ d - n } / ${ d })`;
}

/**
 * CSS for a container or a column.
 *
 * @param {string} selector One class selector.
 * @param {Object} spec     { type, columnGap, rowGap } or { type, width, widthTablet, widthMobile, gap, spacing }.
 * @return {string} CSS.
 */
export function columnCss( selector, spec ) {
	if ( typeof selector !== 'string' || ! SELECTOR_PATTERN.test( selector ) || ! isObject( spec ) ) {
		return '';
	}

	const type = Object.prototype.hasOwnProperty.call( spec, 'type' ) ? spec.type : 'column';

	if ( type === 'container' ) {
		const columnGap = int( own( spec, 'columnGap' ), 0, MAX_GAP, DEFAULT_GAP );
		const rowGap = int( own( spec, 'rowGap' ), 0, MAX_GAP, DEFAULT_GAP );
		return `${ selector }{column-gap:${ columnGap }px;row-gap:${ rowGap }px}`;
	}

	if ( type !== 'column' ) {
		return '';
	}

	const desktop = width( own( spec, 'width' ), '1_1' );
	const tablet = width( own( spec, 'widthTablet' ), '' );
	const mobile = width( own( spec, 'widthMobile' ), '' );
	const gap = int( own( spec, 'gap' ), 0, MAX_GAP, DEFAULT_GAP );
	const spacing = int( own( spec, 'spacing' ), 0, MAX_SPACING, 0 );

	let css = `${ selector }{flex:0 0 ${ basis( desktop, gap ) }${ spacing > 0 ? `;row-gap:${ spacing }px` : '' }}`;

	const tabletWidth = tablet !== '' ? tablet : desktop;
	if ( tabletWidth !== desktop ) {
		css += `@media (max-width:${ BREAKPOINTS.tablet }px){${ selector }{flex:0 0 ${ basis( tabletWidth, gap ) }}}`;
	}

	const mobileWidth = mobile !== '' ? mobile : '1_1';
	if ( mobileWidth !== tabletWidth ) {
		css += `@media (max-width:${ BREAKPOINTS.mobile }px){${ selector }{flex:0 0 ${ basis( mobileWidth, gap ) }}}`;
	}

	return css;
}
