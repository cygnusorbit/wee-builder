/**
 * URL input; warns when the editor's safeHref would reject the value (the
 * server applies the same rules and drops it).
 */
import { __ } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { safeHref } from '../../support/safeHref';

export function isRejectedUrl( value ) {
	return typeof value === 'string' && value.trim() !== '' && safeHref( value ) === '';
}

export function UrlField( { field, value, onChange, label } ) {
	const id = useId();
	const text = typeof value === 'string' ? value : '';
	const bad = isRejectedUrl( text );
	return (
		<FieldWrap
			id={ id }
			label={ label || field.label }
			help={ bad ? __( 'This link is not allowed and will be removed.', 'wee-builder' ) : field.help }
			className={ bad ? 'has-error' : '' }
		>
			<input
				id={ id }
				className="wee-input"
				type="url"
				inputMode="url"
				placeholder="https://"
				aria-invalid={ bad ? 'true' : undefined }
				value={ text }
				onChange={ ( event ) => onChange( event.target.value ) }
			/>
		</FieldWrap>
	);
}

export default UrlField;
