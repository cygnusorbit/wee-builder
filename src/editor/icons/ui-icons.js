/**
 * Editor UI icons: original 24x24 line drawings (currentColor), built with
 * createElement so no icon package is needed.
 */
import { createElement } from '@wordpress/element';

const svg = ( name, ...children ) =>
	createElement(
		'svg',
		{
			xmlns: 'http://www.w3.org/2000/svg',
			viewBox: '0 0 24 24',
			width: 20,
			height: 20,
			fill: 'none',
			stroke: 'currentColor',
			strokeWidth: 1.8,
			strokeLinecap: 'round',
			strokeLinejoin: 'round',
			'aria-hidden': true,
			focusable: 'false',
			className: 'wee-ui-icon wee-ui-icon--' + name,
		},
		...children
	);

const p = ( d ) => createElement( 'path', { d, key: d } );
const rect = ( x, y, w, h, rx ) => createElement( 'rect', { key: `${ x }${ y }${ w }${ h }`, x, y, width: w, height: h, rx } );

export const UI_ICONS = {
	undo: svg( 'undo', p( 'M9 7L4 12l5 5' ), p( 'M4 12h11a5 5 0 0 1 0 10h-4' ) ),
	redo: svg( 'redo', p( 'M15 7l5 5-5 5' ), p( 'M20 12H9a5 5 0 0 0 0 10h4' ) ),
	desktop: svg( 'desktop', rect( 2.5, 4, 19, 12, 1.5 ), p( 'M8 20h8M12 16v4' ) ),
	tablet: svg( 'tablet', rect( 5, 2.5, 14, 19, 2 ), p( 'M11 18.5h2' ) ),
	mobile: svg( 'mobile', rect( 7, 2.5, 10, 19, 2 ), p( 'M11 18.5h2' ) ),
	pin: svg( 'pin', p( 'M12 17v5' ), p( 'M9 3h6l-1 6 3 3v2H7v-2l3-3z' ) ),
	folder: svg( 'folder', p( 'M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z' ) ),
	more: svg( 'more', createElement( 'circle', { key: 'a', cx: 12, cy: 5.5, r: 1.2 } ), createElement( 'circle', { key: 'b', cx: 12, cy: 12, r: 1.2 } ), createElement( 'circle', { key: 'c', cx: 12, cy: 18.5, r: 1.2 } ) ),
	eye: svg( 'eye', p( 'M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z' ), createElement( 'circle', { key: 'c', cx: 12, cy: 12, r: 3 } ) ),
	eyeOff: svg( 'eye-off', p( 'M3 3l18 18' ), p( 'M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10.5 7 10.5 7a17 17 0 0 1-3 3.7M6.6 6.6C3.4 8.6 1.5 12 1.5 12s4 7 10.5 7a9.6 9.6 0 0 0 5.3-1.6' ), p( 'M9.9 9.9a3 3 0 0 0 4.2 4.2' ) ),
	trash: svg( 'trash', p( 'M4 7h16M10 11v6M14 11v6' ), p( 'M6 7l1 13h10l1-13M9 7V4h6v3' ) ),
	copy: svg( 'copy', rect( 8, 8, 12, 12, 2 ), p( 'M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3' ) ),
	layers: svg( 'layers', p( 'M12 3l9 5-9 5-9-5 9-5z' ), p( 'M3 13l9 5 9-5' ) ),
	chevron: svg( 'chevron', p( 'M9 6l6 6-6 6' ) ),
	plus: svg( 'plus', p( 'M12 5v14M5 12h14' ) ),
	heart: svg( 'heart', p( 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z' ) ),
	zoom: svg( 'zoom', createElement( 'circle', { key: 'c', cx: 11, cy: 11, r: 6 } ), p( 'M20 20l-4.2-4.2M11 8.5v5M8.5 11h5' ) ),
	download: svg( 'download', p( 'M12 4v11M7 11l5 5 5-5M5 20h14' ) ),
	upload: svg( 'upload', p( 'M12 16V5M7 9l5-5 5 5M5 20h14' ) ),
	refresh: svg( 'refresh', p( 'M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5' ), p( 'M4 13a8 8 0 0 0 14 4.5L20 15M20 20v-5h-5' ) ),
	save: svg( 'save', p( 'M5 4h11l3 3v13H5z' ), p( 'M8 4v5h7V4M8 20v-6h8v6' ) ),
	sliders: svg( 'sliders', p( 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h.01' ), createElement( 'circle', { key: 'a', cx: 16, cy: 6, r: 2 } ), createElement( 'circle', { key: 'b', cx: 10, cy: 12, r: 2 } ), createElement( 'circle', { key: 'c', cx: 18, cy: 18, r: 2 } ) ),
	close: svg( 'close', p( 'M6 6l12 12M18 6L6 18' ) ),
	drag: svg( 'drag', p( 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01' ) ),
	link: svg( 'link', p( 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1' ), p( 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' ) ),
	exit: svg( 'exit', p( 'M10 4H5v16h5' ), p( 'M14 8l4 4-4 4M18 12H9' ) ),
	search: svg( 'search', createElement( 'circle', { key: 'c', cx: 11, cy: 11, r: 6.5 } ), p( 'M20 20l-4.2-4.2' ) ),
	draft: svg( 'draft', p( 'M7 3h7l4 4v14H7z' ), p( 'M14 3v4h4M9.5 12h5M9.5 16h5' ) ),
	keyboard: svg( 'keyboard', rect( 2.5, 6, 19, 12, 2 ), p( 'M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7 14h10' ) ),
	up: svg( 'up', p( 'M12 19V5M6 11l6-6 6 6' ) ),
	down: svg( 'down', p( 'M12 5v14M6 13l6 6 6-6' ) ),
};

/**
 * @param {string} name Icon name.
 * @return {Object|null} SVG element.
 */
export function uiIcon( name ) {
	return Object.prototype.hasOwnProperty.call( UI_ICONS, name ) ? UI_ICONS[ name ] : null;
}
