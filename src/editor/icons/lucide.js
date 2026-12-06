/**
 * Icon set for the icon element: slug -> inner SVG markup (shapes only; no
 * scripts, no attributes other than geometry). The wrapper <svg> (viewBox
 * 0 0 24 24, stroke, ...) is added by whoever renders it.
 *
 * Mirrored by the PHP map WeeBuilder\Elements\Core\Icon::ICONS, which renders
 * the page; lucide.test.js fails when the two differ.
 *
 * Shapes are from Lucide (https://lucide.dev), ISC licence, see
 * LICENSE-lucide.txt in the plugin root.
 */
export const ICONS = {
	'arrow-down': '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
	'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
	'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
	'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
	'calendar': '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
	'check': '<path d="M20 6 9 17l-5-5"/>',
	'chevron-down': '<path d="m6 9 6 6 6-6"/>',
	'chevron-left': '<path d="m15 18-6-6 6-6"/>',
	'chevron-right': '<path d="m9 18 6-6-6-6"/>',
	'chevron-up': '<path d="m18 15-6-6-6 6"/>',
	'circle': '<circle cx="12" cy="12" r="10"/>',
	'clock': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
	'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
	'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
	'heart': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
	'home': '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
	'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
	'mail': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
	'map-pin': '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
	'menu': '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>',
	'minus': '<path d="M5 12h14"/>',
	'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
	'search': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
	'square': '<rect width="18" height="18" x="3" y="3" rx="2"/>',
	'star': '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
	'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
	'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};

/**
 * True when slug names an icon in the map (own keys only: 'constructor' and
 * '__proto__' are not icons).
 *
 * @param {*} slug Raw value.
 * @return {boolean} Known or not.
 */
export function hasIcon( slug ) {
	return (
		typeof slug === 'string' &&
		Object.prototype.hasOwnProperty.call( ICONS, slug )
	);
}

/**
 * Human label for a slug: 'map-pin' -> 'Map pin'.
 *
 * @param {string} slug Icon slug.
 * @return {string} Label.
 */
export function iconLabel( slug ) {
	const words = String( slug ).replace( /-/g, ' ' );
	return words.charAt( 0 ).toUpperCase() + words.slice( 1 );
}
