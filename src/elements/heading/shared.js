/**
 * Values shared by the heading's edit and save.
 * LEVELS must stay in step with the level attribute (a test checks it).
 */

export const LEVELS = [ 1, 2, 3, 4, 5, 6 ];

export const DEFAULT_LEVEL = 2;

export const HEADING_CLASS = 'wee-heading';

/**
 * A heading level that is safe to render: an integer 1 to 6, else 2.
 *
 * @param {*} level Raw attribute value.
 * @return {number} One of LEVELS.
 */
export function safeLevel( level ) {
	return typeof level === 'number' && LEVELS.includes( level )
		? level
		: DEFAULT_LEVEL;
}

/**
 * Tag name for a raw level attribute: 'h1' to 'h6'.
 *
 * @param {*} level Raw attribute value.
 * @return {string} Tag name.
 */
export function headingTag( level ) {
	return 'h' + safeLevel( level );
}
