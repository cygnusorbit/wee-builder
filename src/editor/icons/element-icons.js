/**
 * Element icons for the builder's element panel, keyed by element type (the
 * value of Element::icon() in PHP). Inline SVG (24x24, currentColor), built
 * with createElement so no icon package is needed.
 */
import { createElement } from '@wordpress/element';
import { EXTRA_ELEMENT_ICONS, CORE_ICON_OVERRIDES } from './extra-element-icons';
import { AVADA_ELEMENT_ICONS } from './avada-element-icons';

const svg = ( ...children ) =>
	createElement(
		'svg',
		{
			xmlns: 'http://www.w3.org/2000/svg',
			viewBox: '0 0 24 24',
			width: 24,
			height: 24,
			fill: 'none',
			style: { fill: 'none' },
			stroke: 'currentColor',
			strokeWidth: 1.8,
			strokeLinecap: 'round',
			strokeLinejoin: 'round',
			'aria-hidden': true,
			focusable: 'false',
		},
		...children
	);

const p = ( d ) => createElement( 'path', { d, key: d } );

export const containerIcon = svg(
	createElement( 'rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 2, strokeDasharray: '3 2' } ),
	p( 'M7 9h10M7 15h10' )
);
export const columnIcon = svg(
	createElement( 'rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 2 } ),
	p( 'M9 4v16M15 4v16' )
);
export const headingIcon = svg( p( 'M6 4v16M18 4v16M6 12h12' ) );
export const textIcon = svg( p( 'M4 6h16M4 11h16M4 16h16M4 21h10' ) );
export const buttonIcon = svg(
	createElement( 'rect', { key: 'r', x: 3, y: 8, width: 18, height: 8, rx: 4 } ),
	p( 'M9 12h6' )
);
export const imageIcon = svg(
	createElement( 'rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 2 } ),
	createElement( 'circle', { key: 'c', cx: 9, cy: 10, r: 1.5 } ),
	p( 'M21 16l-5-5-9 9' )
);
export const iconIcon = svg( p( 'M12 3l2.6 5.6 6.1.8-4.5 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.3 9.4l6.1-.8L12 3z' ) );
export const spacerIcon = svg( p( 'M12 3v5M9.5 5.5L12 3l2.5 2.5M12 21v-5M9.5 18.5L12 21l2.5-2.5M4 12h3M10.5 12h3M17 12h3' ) );
export const dividerIcon = svg( p( 'M3 12h18' ), p( 'M8 6.5h.01M12 6.5h.01M16 6.5h.01M8 17.5h.01M12 17.5h.01M16 17.5h.01' ) );

// P4a elements.
export const imageBoxIcon = svg(
	createElement( 'rect', { key: 'r', x: 3, y: 3, width: 18, height: 18, rx: 2 } ),
	createElement( 'rect', { key: 'm', x: 6, y: 6, width: 12, height: 7, rx: 1 } ),
	p( 'M7 16.5h10M9 19h6' )
);
export const iconBoxIcon = svg(
	createElement( 'rect', { key: 'r', x: 3, y: 3, width: 18, height: 18, rx: 2 } ),
	createElement( 'circle', { key: 'c', cx: 12, cy: 9.5, r: 3 } ),
	p( 'M7 16.5h10M9 19h6' )
);
export const counterIcon = svg( p( 'M4 8l2-2v12' ), p( 'M10 8a2 2 0 0 1 4 0c0 2-4 4-4 6v4h4' ), p( 'M17 6h3l-2 5a2.5 2.5 0 1 1-1.5 4.5' ) );
export const socialIconsIcon = svg(
	createElement( 'circle', { key: 'a', cx: 6, cy: 12, r: 2.5 } ),
	createElement( 'circle', { key: 'b', cx: 18, cy: 6, r: 2.5 } ),
	createElement( 'circle', { key: 'c', cx: 18, cy: 18, r: 2.5 } ),
	p( 'M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6' )
);
export const siteLogoIcon = svg(
	createElement( 'circle', { key: 'c', cx: 12, cy: 12, r: 9 } ),
	p( 'M8 15l2.5-6 1.5 4 1.5-4L16 15' )
);
export const searchIcon = svg( createElement( 'circle', { key: 'c', cx: 11, cy: 11, r: 7 } ), p( 'M20 20l-4-4' ) );

// P4b elements.
export const tabsIcon = svg( p( 'M3 8h18v12H3z' ), p( 'M3 8V5h6v3M9 5h6v3' ) );
export const accordionIcon = svg(
	createElement( 'rect', { key: 'a', x: 3, y: 3, width: 18, height: 5, rx: 1 } ),
	createElement( 'rect', { key: 'b', x: 3, y: 10, width: 18, height: 11, rx: 1 } ),
	p( 'M15 5l1.5 1.5L18 5' )
);
export const navMenuIcon = svg( p( 'M3 6h4M10 6h4M17 6h4' ), p( 'M3 12h18' ), p( 'M3 18h12' ) );
export const postsGridIcon = svg(
	createElement( 'rect', { key: 'a', x: 3, y: 3, width: 8, height: 8, rx: 1 } ),
	createElement( 'rect', { key: 'b', x: 13, y: 3, width: 8, height: 8, rx: 1 } ),
	p( 'M3 15h8M3 19h6M13 15h8M13 19h6' )
);


// Widgets pack icons.
const widgetIcon = svg( createElement( 'rect', { key: 'r', x: 3, y: 5, width: 18, height: 14, rx: 3 } ), p( 'M8 12h8' ) );
const listIcon = svg( p( 'M9 6h11M9 12h11M9 18h11' ), p( 'M4 6h.01M4 12h.01M4 18h.01' ) );
const tableIcon = svg( createElement( 'rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 2 } ), p( 'M3 10h18M3 15h18M9 4v16' ) );
const clockIcon = svg( createElement( 'circle', { key: 'c', cx: 12, cy: 12, r: 9 } ), p( 'M12 7v5l3 2' ) );
const playIcon = svg( createElement( 'rect', { key: 'r', x: 3, y: 5, width: 18, height: 14, rx: 3 } ), p( 'M10 9l5 3-5 3z' ) );
const codeIcon = svg( p( 'M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14' ) );
const barIcon = svg( createElement( 'rect', { key: 'r', x: 3, y: 9, width: 18, height: 6, rx: 3 } ), p( 'M3 12h11' ) );
const quoteIcon = svg( p( 'M7 8h4v4H7zM13 8h4v4h-4z' ), p( 'M9 12c0 2-1 3-2 4M15 12c0 2-1 3-2 4' ) );
const frameIcon = svg( createElement( 'rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 2 } ), p( 'M3 9h18M6.5 6.5h.01M9 6.5h.01' ) );
const splitIcon = svg( createElement( 'rect', { key: 'r', x: 3, y: 5, width: 18, height: 14, rx: 2 } ), p( 'M12 5v14M9 10l-2 2 2 2M15 10l2 2-2 2' ) );
const shareIcon = svg( createElement( 'circle', { key: 'a', cx: 6, cy: 12, r: 2.5 } ), createElement( 'circle', { key: 'b', cx: 18, cy: 6, r: 2.5 } ), createElement( 'circle', { key: 'c', cx: 18, cy: 18, r: 2.5 } ), p( 'M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6' ) );
const timelineIcon = svg( p( 'M12 3v18' ), createElement( 'circle', { key: 'a', cx: 12, cy: 7, r: 2 } ), createElement( 'circle', { key: 'b', cx: 12, cy: 17, r: 2 } ), p( 'M14 7h6M4 17h6' ) );

/**
 * Element type -> icon.
 */
export const ELEMENT_ICONS = {
	container: containerIcon,
	column: columnIcon,
	heading: headingIcon,
	text: textIcon,
	button: buttonIcon,
	image: imageIcon,
	icon: iconIcon,
	spacer: spacerIcon,
	divider: dividerIcon,
	'image-box': imageBoxIcon,
	'icon-box': iconBoxIcon,
	counter: counterIcon,
	'social-icons': socialIconsIcon,
	'site-logo': siteLogoIcon,
	search: searchIcon,
	badge: widgetIcon,
	'progress-bar': barIcon,
	'icon-list': listIcon,
	'code-block': codeIcon,
	countdown: clockIcon,
	testimonial: quoteIcon,
	'pricing-plan': widgetIcon,
	'pricing-toggle': widgetIcon,
	'data-table': tableIcon,
	'pricing-list': tableIcon,
	'share-buttons': shareIcon,
	'browser-frame': frameIcon,
	marquee: listIcon,
	'before-after': splitIcon,
	video: playIcon,
	'announcement-bar': widgetIcon,
	timeline: timelineIcon,
	'scroll-progress': barIcon,
	'section-rail': barIcon,
	'floating-objects': widgetIcon,
	'download-button': buttonIcon,
	'custom-cursor': widgetIcon,
	'color-scheme-toggle': widgetIcon,
	tabs: tabsIcon,
	accordion: accordionIcon,
	'nav-menu': navMenuIcon,
	'posts-grid': postsGridIcon,
};

/**
 * Icon for an element type, or the container icon for an unknown type.
 *
 * @param {string} type Element type.
 * @return {Object} SVG element.
 */
export function elementIcon( type ) {
	const has = ( map ) => Object.prototype.hasOwnProperty.call( map, type );
	if ( has( CORE_ICON_OVERRIDES ) ) {
		return CORE_ICON_OVERRIDES[ type ];
	}
	if ( has( ELEMENT_ICONS ) ) {
		return ELEMENT_ICONS[ type ];
	}
	if ( has( EXTRA_ELEMENT_ICONS ) ) {
		return EXTRA_ELEMENT_ICONS[ type ];
	}
	return has( AVADA_ELEMENT_ICONS ) ? AVADA_ELEMENT_ICONS[ type ] : containerIcon;
}
