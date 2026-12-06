/**
 * Values shared by the image's edit and save.
 */
import { safeHref } from '../button/safeHref';

export const IMAGE_CLASS = 'wee-image';

// Editor-only mirror of the .wee-image rule in assets/frontend.css.
export const EDITOR_BASE = 'max-width:100%;height:auto;vertical-align:middle';

/**
 * A URL that is safe to put in an img src, or '' (then no src is emitted).
 * Same check as button links (safeHref), and mailto:/tel: are refused too
 * because they are not images.
 *
 * @param {*} url Raw attribute value.
 * @return {string} Cleaned URL or ''.
 */
export function imageSrc( url ) {
	if ( typeof url !== 'string' ) {
		return '';
	}
	const clean = safeHref( url );
	return /^(mailto|tel):/i.test( clean ) ? '' : clean;
}

/**
 * Alt text: always a string, '' when missing.
 *
 * @param {*} alt Raw attribute value.
 * @return {string} Alt text.
 */
export function imageAlt( alt ) {
	return typeof alt === 'string' ? alt : '';
}
