/**
 * Rich text, P2 version: a textarea with the allowed inline tags listed
 * (the server keeps only those tags; inline editing on the canvas is P3).
 */
import { __ } from '@wordpress/i18n';
import { TextareaField } from './TextareaField';

export const RICHTEXT_TAGS = Object.freeze( [ 'a', 'strong', 'em', 'b', 'i', 'u', 'br', 'span' ] );

export function RichTextField( props ) {
	const hint =
		__( 'Allowed HTML tags:', 'wee-builder' ) + ' ' + RICHTEXT_TAGS.map( ( t ) => '<' + t + '>' ).join( ' ' );
	return <TextareaField { ...props } help={ hint } />;
}

export default RichTextField;
