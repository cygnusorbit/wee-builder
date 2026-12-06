/**
 * Values shared by the icon's edit and save.
 */
import { ICONS } from './icons';

export const ICON_CLASS = 'wee-icon';

// Editor-only mirror of the .wee-icon rule in assets/frontend.css.
export const EDITOR_BASE = 'display:inline-flex;line-height:1';

/**
 * True when slug names an icon in the map (own keys only: 'constructor' and
 * '__proto__' are not icons).
 *
 * @param {*} slug Raw attribute value.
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
	const words = slug.replace( /-/g, ' ' );
	return words.charAt( 0 ).toUpperCase() + words.slice( 1 );
}

/**
 * The <svg> for a slug, or null for an unknown or empty slug.
 * The inner markup comes from our own constant map, never from user input.
 *
 * @param {Object} props
 * @param {*}      props.slug  Raw attribute value.
 * @param {Object} props.style Optional inline style (editor preview only).
 */
export function IconSvg( { slug, style } ) {
	if ( ! hasIcon( slug ) ) {
		return null;
	}
	return (
		<svg
			aria-hidden="true"
			focusable="false"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			style={ style }
			dangerouslySetInnerHTML={ { __html: ICONS[ slug ] } }
		/>
	);
}
