/**
 * Small 16x16 line icons for the icon-button (choose) controls of the Style
 * tab: direction arrows, flex alignment and distribution, text alignment,
 * link. Original drawings (currentColor), built with createElement.
 */
import { createElement } from '@wordpress/element';

const svg = ( name, children ) =>
	createElement(
		'svg',
		{
			xmlns: 'http://www.w3.org/2000/svg',
			viewBox: '0 0 16 16',
			width: 16,
			height: 16,
			fill: 'none',
			stroke: 'currentColor',
			strokeWidth: 1.4,
			strokeLinecap: 'round',
			strokeLinejoin: 'round',
			'aria-hidden': true,
			focusable: 'false',
			className: 'wee-choose-icon wee-choose-icon--' + name,
		},
		children
	);

const path = ( d, key ) => createElement( 'path', { d, key: key || d } );
// Letters (Aa / AA / aa) drawn as text so the case buttons read like Elementor's.
const glyph = ( name, letters ) => svg( name, [ createElement( 'text', { key: 't', x: 8, y: 11.4, textAnchor: 'middle', fontSize: 9.5, fontWeight: 600, fill: 'currentColor', stroke: 'none', fontFamily: 'inherit' }, letters ) ] );
const bar = ( x, y, w, h, key ) => createElement( 'rect', { x, y, width: w, height: h, rx: 0.6, fill: 'currentColor', stroke: 'none', key: key || x + '-' + y } );

// Three bars of different length on a frame line: cross-axis alignment.
const align = ( mode ) => {
	const frame = { start: 'M2 2.5h12', center: 'M2 8h12', end: 'M2 13.5h12', stretch: 'M2 2.5h12M2 13.5h12', baseline: 'M2 8h12' }[ mode ];
	const h = { start: [ 7, 9, 5 ], center: [ 7, 9, 5 ], end: [ 7, 9, 5 ], stretch: [ 11, 11, 11 ], baseline: [ 7, 9, 5 ] }[ mode ];
	const y = ( n ) => ( { start: 4, center: 8 - n / 2, end: 12 - n, stretch: 2.5 + 0.5, baseline: 8 - n / 2 }[ mode ] );
	return svg( 'align-' + mode, [ path( frame, 'f' ), ...h.map( ( n, i ) => bar( 3.5 + i * 3.6, y( n ), 2, n, 'b' + i ) ) ] );
};

// Three bars on the main axis: justify-content.
const justify = ( mode ) => {
	const xs = {
		start: [ 3, 5.5, 8 ],
		center: [ 5.5, 8, 10.5 ],
		end: [ 8, 10.5, 13 ],
		between: [ 3, 7.2, 11.4 ],
		around: [ 4, 7.2, 10.4 ],
		evenly: [ 4.4, 7.2, 10 ],
	}[ mode ];
	return svg( 'justify-' + mode, [ path( 'M1.5 2.5v11M14.5 2.5v11', 'f' ), ...xs.map( ( x, i ) => bar( x, 5, 1.6, 6, 'b' + i ) ) ] );
};

const text = ( mode ) => {
	const rows = {
		left: [ [ 2, 14 ], [ 2, 10 ], [ 2, 12 ], [ 2, 8 ] ],
		center: [ [ 2, 14 ], [ 4, 12 ], [ 3, 13 ], [ 5, 11 ] ],
		right: [ [ 2, 14 ], [ 6, 14 ], [ 4, 14 ], [ 8, 14 ] ],
		justify: [ [ 2, 14 ], [ 2, 14 ], [ 2, 14 ], [ 2, 14 ] ],
	}[ mode ];
	return svg( 'text-' + mode, rows.map( ( r, i ) => path( 'M' + r[ 0 ] + ' ' + ( 3.5 + i * 3 ) + 'H' + r[ 1 ], 'r' + i ) ) );
};

export const CHOOSE_ICONS = {
	'arrow-right': svg( 'arrow-right', [ path( 'M2.5 8h11' ), path( 'M9.5 4l4 4-4 4', 'h' ) ] ),
	'arrow-left': svg( 'arrow-left', [ path( 'M13.5 8h-11' ), path( 'M6.5 4l-4 4 4 4', 'h' ) ] ),
	'arrow-down': svg( 'arrow-down', [ path( 'M8 2.5v11' ), path( 'M4 9.5l4 4 4-4', 'h' ) ] ),
	'arrow-up': svg( 'arrow-up', [ path( 'M8 13.5v-11' ), path( 'M4 6.5l4-4 4 4', 'h' ) ] ),
	'align-start': align( 'start' ),
	'align-center': align( 'center' ),
	'align-end': align( 'end' ),
	'align-stretch': align( 'stretch' ),
	'align-baseline': align( 'baseline' ),
	'justify-start': justify( 'start' ),
	'justify-center': justify( 'center' ),
	'justify-end': justify( 'end' ),
	'justify-between': justify( 'between' ),
	'justify-around': justify( 'around' ),
	'justify-evenly': justify( 'evenly' ),
	'text-left': text( 'left' ),
	'text-center': text( 'center' ),
	'text-right': text( 'right' ),
	'text-justify': text( 'justify' ),
	wrap: svg( 'wrap', [ path( 'M2.5 4h9a2.5 2.5 0 0 1 0 5h-6' ), path( 'M7.5 6.5L5 9l2.5 2.5', 'h' ) ] ),
	nowrap: svg( 'nowrap', [ path( 'M2.5 8h11' ), path( 'M10.5 5l3 3-3 3', 'h' ) ] ),
	eye: svg( 'eye', [ path( 'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z' ), path( 'M8 6.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z' ) ] ),
	'eye-off': svg( 'eye-off', [ path( 'M2.5 2.5l11 11' ), path( 'M6.6 4a6.4 6.4 0 0 1 1.4-.5c4 0 6.5 4.5 6.5 4.5a11 11 0 0 1-1.7 2.2M9.6 9.7A1.7 1.7 0 0 1 6.3 8.4M4 5.4A11 11 0 0 0 1.5 8S4 12.5 8 12.5c.9 0 1.7-.2 2.4-.5' ) ] ),
	'overflow-auto': svg( 'overflow-auto', [ path( 'M3 3h8v10H3z' ), path( 'M13.5 4v8' ) ] ),
	pencil: svg( 'pencil', [ path( 'M3 13l.6-2.8L10.8 3a1.3 1.3 0 0 1 1.8 0l.4.4a1.3 1.3 0 0 1 0 1.8L5.8 12.4 3 13z' ), path( 'M9.5 4.5l2 2', 'h' ) ] ),
	link: svg( 'link', [ path( 'M7 9.2a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 0 0-3.7-3.7l-.7.7' ), path( 'M9 6.8a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 0 0 3.7 3.7l.7-.7', 'h' ) ] ),
	chevron: svg( 'chevron', [ path( 'M4 6l4 4 4-4' ) ] ),
	dash: svg( 'dash', [ path( 'M4.5 8h7' ) ] ),
	'text-underline': svg( 'text-underline', [ path( 'M4.5 2.5h7M8 2.5v8.5M4 13.5h8' ) ] ),
	'text-strike': svg( 'text-strike', [ path( 'M4.5 2.5h7M8 2.5v11M3 8h10' ) ] ),
	'text-overline': svg( 'text-overline', [ path( 'M4 2h8M4.5 5h7M8 5v8.5' ) ] ),
	'case-capitalize': glyph( 'case-capitalize', 'Aa' ),
	'case-upper': glyph( 'case-upper', 'AA' ),
	'case-lower': glyph( 'case-lower', 'aa' ),
	'dir-ltr': svg( 'dir-ltr', [ path( 'M9 2.5H6.8a2.8 2.8 0 0 0 0 5.6H9M9 2.5v8M11.5 2.5v8' ), path( 'M2.5 13h11M11.5 11.2l2 1.8-2 1.8', 'h' ) ] ),
	'dir-rtl': svg( 'dir-rtl', [ path( 'M7 2.5h2.2a2.8 2.8 0 0 1 0 5.6H7M7 2.5v8M4.5 2.5v8' ), path( 'M13.5 13h-11M4.5 11.2l-2 1.8 2 1.8', 'h' ) ] ),
	italic: svg( 'italic', [ path( 'M10.5 2.5h-3M8.5 13.5h-3M9.5 2.5l-3 11' ) ] ),
	'order-start': svg( 'order-start', [ path( 'M8 13V3' ), path( 'M4 7l4-4 4 4', 'h' ) ] ),
	'order-end': svg( 'order-end', [ path( 'M8 3v10' ), path( 'M4 9l4 4 4-4', 'h' ) ] ),
	grow: svg( 'grow', [ path( 'M2.5 8h11' ), path( 'M5 5.5L2.5 8 5 10.5M11 5.5L13.5 8 11 10.5', 'h' ) ] ),
	shrink: svg( 'shrink', [ path( 'M2 8h4M10 8h4' ), path( 'M4.5 5.5L7 8l-2.5 2.5M11.5 5.5L9 8l2.5 2.5', 'h' ) ] ),
};

/**
 * @param {string} name Icon name.
 * @return {Object|null} SVG element.
 */
export function chooseIcon( name ) {
	return Object.prototype.hasOwnProperty.call( CHOOSE_ICONS, name ) ? CHOOSE_ICONS[ name ] : null;
}
