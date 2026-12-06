/**
 * Link attributes of the button, shared by save and edit so the editor shows
 * exactly what is saved.
 */
import { safeHref } from './safeHref';

/**
 * Tokens of a rel value: letters, digits and hyphens only, lower case, no
 * duplicates. Anything else is dropped.
 *
 * @param {*} rel Raw rel attribute.
 * @return {string[]} Tokens.
 */
function relTokens( rel ) {
	if ( typeof rel !== 'string' ) {
		return [];
	}
	const tokens = [];
	for ( const token of rel.split( /\s+/ ) ) {
		const clean = token.toLowerCase();
		if ( /^[a-z][a-z0-9-]*$/.test( clean ) && ! tokens.includes( clean ) ) {
			tokens.push( clean );
		}
	}
	return tokens;
}

/**
 * The only target value the button supports.
 *
 * @param {*} target Raw target attribute.
 * @return {string|undefined} '_blank' or undefined.
 */
export function safeTarget( target ) {
	return target === '_blank' ? '_blank' : undefined;
}

/**
 * Sanitised rel value. A '_blank' target always gets noopener and noreferrer.
 *
 * @param {*} rel    Raw rel attribute.
 * @param {*} target Raw target attribute.
 * @return {string|undefined} rel value, or undefined when empty.
 */
export function safeRel( rel, target ) {
	const tokens = relTokens( rel );
	if ( safeTarget( target ) ) {
		for ( const required of [ 'noopener', 'noreferrer' ] ) {
			if ( ! tokens.includes( required ) ) {
				tokens.push( required );
			}
		}
	}
	return tokens.length ? tokens.join( ' ' ) : undefined;
}

/**
 * Props for the <a>: href (only when safe), target and rel.
 * Undefined values are omitted by React.
 *
 * @param {Object} attributes Block attributes.
 * @return {{href: (string|undefined), target: (string|undefined), rel: (string|undefined)}} Link props.
 */
export function linkProps( attributes ) {
	const attrs = attributes || {};
	return {
		href: safeHref( attrs.url ) || undefined,
		target: safeTarget( attrs.target ),
		rel: safeRel( attrs.rel, attrs.target ),
	};
}

export const BUTTON_CLASS = 'wee-button';
