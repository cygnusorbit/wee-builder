/**
 * Values shared by the container's edit, save and variations.
 * Keep TAGS and WIDTHS in step with the enums in block.json (a test checks it).
 */

export const TAGS = [
	'div',
	'section',
	'header',
	'footer',
	'main',
	'article',
	'aside',
];

export const WIDTHS = [ 'boxed', 'full' ];

/**
 * A tag that is safe to render: anything outside TAGS becomes 'div'.
 *
 * @param {*} tag Raw attribute value.
 * @return {string} One of TAGS.
 */
export function safeTag( tag ) {
	return typeof tag === 'string' && TAGS.includes( tag ) ? tag : 'div';
}

/**
 * A known content width, defaulting to 'boxed'.
 *
 * @param {*} width Raw attribute value.
 * @return {string} One of WIDTHS.
 */
export function safeWidth( width ) {
	return typeof width === 'string' && WIDTHS.includes( width )
		? width
		: 'boxed';
}

/**
 * Class names for the wrapper (same in the editor and in saved markup).
 *
 * @param {*} width Raw contentWidth attribute.
 * @return {string} Class list.
 */
export function containerClassName( width ) {
	return 'wee-container wee-container--' + safeWidth( width );
}
