/**
 * Image `{ id, url, alt }`: URL and alt text inputs, plus "Choose image"
 * through the WordPress media library when `wp.media` is on the page.
 */
import { __ } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';

const asImage = ( v ) => ( {
	id: v && Number.isInteger( v.id ) ? v.id : 0,
	url: v && typeof v.url === 'string' ? v.url : '',
	alt: v && typeof v.alt === 'string' ? v.alt : '',
} );

export function mediaLibrary( win ) {
	const w = win || ( typeof window !== 'undefined' ? window : undefined );
	return w && w.wp && typeof w.wp.media === 'function' ? w.wp.media : null;
}

export function ImageField( { field, value, onChange, win } ) {
	const urlId = useId();
	const altId = useId();
	const image = asImage( value );
	const media = mediaLibrary( win );
	const pick = () => {
		const frame = media( { title: field.label, multiple: false, library: { type: 'image' } } );
		frame.on( 'select', () => {
			const a = frame.state().get( 'selection' ).first().toJSON();
			onChange( { id: Number( a.id ) || 0, url: String( a.url || '' ), alt: String( a.alt || image.alt ) } );
		} );
		frame.open();
	};
	return (
		<div className="wee-field-group">
			{ image.url ? <img className="wee-image-preview" src={ image.url } alt="" /> : null }
			{ media ? (
				<button type="button" className="wee-button" onClick={ pick }>
					{ __( 'Choose image', 'wee-builder' ) }
				</button>
			) : null }
			<FieldWrap id={ urlId } label={ field.label + ' ' + __( 'URL', 'wee-builder' ) }>
				<input
					id={ urlId }
					className="wee-input"
					type="url"
					value={ image.url }
					onChange={ ( e ) => onChange( { ...image, id: 0, url: e.target.value } ) }
				/>
			</FieldWrap>
			<FieldWrap id={ altId } label={ __( 'Alternative text', 'wee-builder' ) }>
				<input
					id={ altId }
					className="wee-input"
					type="text"
					value={ image.alt }
					onChange={ ( e ) => onChange( { ...image, alt: e.target.value } ) }
				/>
			</FieldWrap>
		</div>
	);
}

export default ImageField;
