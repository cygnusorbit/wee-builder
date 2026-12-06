/**
 * Link `{ url, target, rel }`: URL, "Open in new tab" and rel tokens, each
 * on/off value as a slide toggle.
 */
import { __ } from '@wordpress/i18n';
import { UrlField } from './UrlField';
import { SlideToggle } from '../SlideToggle';

export const REL_TOKENS = Object.freeze( [ 'nofollow', 'sponsored', 'ugc' ] );

const asLink = ( v ) => ( {
	url: v && typeof v.url === 'string' ? v.url : '',
	target: v && v.target === '_blank' ? '_blank' : '',
	rel: v && typeof v.rel === 'string' ? v.rel : '',
} );

export function LinkField( { field, value, onChange } ) {
	const link = asLink( value );
	const rel = link.rel.split( /\s+/ ).filter( Boolean );
	const setRel = ( token, on ) =>
		onChange( {
			...link,
			rel: REL_TOKENS.filter( ( t ) => ( t === token ? on : rel.includes( t ) ) ).join( ' ' ),
		} );
	return (
		<div className="wee-field-group">
			<UrlField field={ field } value={ link.url } onChange={ ( url ) => onChange( { ...link, url } ) } />
			<SlideToggle
				label={ __( 'Open in new tab', 'wee-builder' ) }
				checked={ link.target === '_blank' }
				onChange={ ( on ) => onChange( { ...link, target: on ? '_blank' : '' } ) }
			/>
			{ REL_TOKENS.map( ( token ) => (
				<SlideToggle key={ token } label={ 'rel="' + token + '"' } checked={ rel.includes( token ) } onChange={ ( on ) => setRel( token, on ) } />
			) ) }
		</div>
	);
}

export default LinkField;
