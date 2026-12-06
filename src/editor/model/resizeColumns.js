/**
 * Column resize with snapping (pure, exact fractions).
 *
 * resizeColumns( widths, index, deltaFraction ) drags the right edge of
 * column `index` by `deltaFraction` of the row width. The new width snaps to
 * the closest allowed fraction (style/columnCss.js WIDTHS, the same list as
 * PHP ColumnCss::WIDTHS). When the next column shares the row (the pair adds
 * up to 1 or less), the pair keeps its sum (so a row that adds up to 1 still
 * does): only pairs where both new widths are allowed fractions are
 * candidates. Otherwise (no pair fits, no next column, or the next column is
 * on another row, as when columns stack on mobile) only the dragged column
 * changes. Snapping is always on.
 *
 * Widths are keys like '1_2'. Comparisons use integer cross-multiplication,
 * so 1/3 + 2/3 is exactly 1.
 */
import { WIDTHS } from '../style/columnCss';

/** '2_3' -> [2, 3]; anything else -> null. */
export function parseFraction( key ) {
	const m = /^(\d+)_(\d+)$/.exec( String( key ) );
	if ( ! m ) {
		return null;
	}
	const n = Number( m[ 1 ] );
	const d = Number( m[ 2 ] );
	return d > 0 && n > 0 && n <= d ? [ n, d ] : null;
}

const value = ( f ) => f[ 0 ] / f[ 1 ];
const equal = ( a, b ) => a[ 0 ] * b[ 1 ] === b[ 0 ] * a[ 1 ];
const sum = ( a, b ) => [ a[ 0 ] * b[ 1 ] + b[ 0 ] * a[ 1 ], a[ 1 ] * b[ 1 ] ];

/** Label for a width key: '2_3' -> '2/3'. */
export const fractionLabel = ( key ) => String( key ).replace( '_', '/' );

/**
 * @param {string[]} widths        Width keys of the row, in order.
 * @param {number}   index         Column whose right edge is dragged.
 * @param {number}   deltaFraction Drag distance / row width (signed).
 * @param {string[]} [allowed]     Allowed keys (default WIDTHS).
 * @return {string[]} New width keys (a new array; unchanged entries kept).
 */
export function resizeColumns( widths, index, deltaFraction, allowed = WIDTHS ) {
	const out = Array.isArray( widths ) ? [ ...widths ] : [];
	const current = parseFraction( out[ index ] );
	if ( ! current || ! Number.isFinite( deltaFraction ) ) {
		return out;
	}
	const fractions = allowed
		.map( ( key ) => ( { key, f: parseFraction( key ) } ) )
		.filter( ( x ) => x.f )
		.sort( ( a, b ) => value( a.f ) - value( b.f ) );
	const target = value( current ) + deltaFraction;
	const closest = ( list ) => {
		let best = null;
		list.forEach( ( c ) => {
			const dist = Math.abs( value( c.f ) - target );
			if ( ! best || dist < best.dist - 1e-12 ) {
				best = { ...c, dist };
			}
		} );
		return best;
	};

	const neighbour = parseFraction( out[ index + 1 ] );
	const pair = neighbour ? sum( current, neighbour ) : null;
	// Only a neighbour on the same row (pair sum <= 1) gives or takes width.
	if ( pair && pair[ 0 ] <= pair[ 1 ] ) {
		const candidates = fractions
			.map( ( c ) => ( { ...c, rest: fractions.find( ( r ) => equal( sum( c.f, r.f ), pair ) ) } ) )
			.filter( ( c ) => c.rest );
		const best = closest( candidates );
		if ( best ) {
			out[ index ] = best.key;
			out[ index + 1 ] = best.rest.key;
			return out;
		}
	}
	const best = closest( fractions );
	if ( best ) {
		out[ index ] = best.key;
	}
	return out;
}

/**
 * The content field a column width is stored in for a device.
 *
 * @param {string} device desktop|tablet|mobile.
 * @return {string} width|widthTablet|widthMobile.
 */
export function widthField( device ) {
	return { tablet: 'widthTablet', mobile: 'widthMobile' }[ device ] || 'width';
}

/**
 * Effective width of a column on a device (tablet inherits desktop; mobile
 * stacks at 1/1 when unset), mirroring Style\ColumnCss.
 *
 * @param {Object} content Column content.
 * @param {string} device  Device.
 * @return {string} Width key.
 */
export function effectiveWidth( content, device ) {
	const c = content || {};
	const desktop = parseFraction( c.width ) ? c.width : '1_1';
	if ( device === 'desktop' ) {
		return desktop;
	}
	const tablet = parseFraction( c.widthTablet ) ? c.widthTablet : desktop;
	if ( device === 'tablet' ) {
		return tablet;
	}
	return parseFraction( c.widthMobile ) ? c.widthMobile : '1_1';
}

/**
 * What dragging the right edge of column `columnId` by `deltaFraction`
 * does on `device`: the content updates (one per changed column, in the
 * device's width field), the new width per column id (for the canvas
 * preview) and a label ("2/3 | 1/3").
 *
 * @param {Object} tree          Tree.
 * @param {string} columnId      Column id.
 * @param {string} device        desktop|tablet|mobile.
 * @param {number} deltaFraction Drag distance / row width.
 * @param {Function} locateFn    model/tree locate().
 * @return {{updates: Object[], widths: Object, label: string}|null} Result.
 */
export function columnResize( tree, columnId, device, deltaFraction, locateFn ) {
	const loc = locateFn( tree, columnId );
	if ( ! loc || loc.node.type !== 'column' || ! loc.parent ) {
		return null;
	}
	const columns = loc.parent.children.filter( ( c ) => c.type === 'column' );
	const index = columns.indexOf( loc.node );
	const before = columns.map( ( c ) => effectiveWidth( c.content, device ) );
	const after = resizeColumns( before, index, deltaFraction );
	const field = widthField( device );
	const updates = [];
	const widths = {};
	columns.forEach( ( c, i ) => {
		if ( after[ i ] !== before[ i ] ) {
			updates.push( { id: c.id, patch: { [ field ]: after[ i ] } } );
			widths[ c.id ] = after[ i ];
		}
	} );
	widths[ columnId ] = after[ index ];
	const label = fractionLabel( after[ index ] ) + ( index + 1 < after.length ? ' | ' + fractionLabel( after[ index + 1 ] ) : '' );
	return { updates, widths, label };
}
