/**
 * Google Fonts for the font pickers (Avada's "Google Fonts" group). The list
 * is the static assets/google-fonts.json (also read by PHP, Style\GoogleFonts,
 * which loads only the families a page really uses).
 *
 * Element-level values cannot be quoted (Compiler rule 10), so families with
 * a word that starts with a digit ("Baloo 2") are offered only where the
 * server quotes the stack: the typography sets in the Site panel.
 */
import { __ } from '@wordpress/i18n';
import list from '../../../../assets/google-fonts.json';

export const GOOGLE_FONTS = list;

const needsQuotes = ( name ) => name.split( ' ' ).some( ( w ) => /^[0-9]/.test( w ) );

/**
 * Picker options for the Google Fonts group.
 *
 * @param {boolean} all Include names that need quotes (typography sets).
 * @return {Object[]} Options { value, label, group }.
 */
export function googleOptions( all = false ) {
	const group = __( 'Google Fonts', 'wee-builder' );
	return GOOGLE_FONTS.filter( ( n ) => all || ! needsQuotes( n ) ).map( ( n ) => ( { value: n, label: n, group } ) );
}
