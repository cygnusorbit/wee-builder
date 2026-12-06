/**
 * Multi-line plain text.
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';

export function TextareaField( { field, value, onChange, help } ) {
	const id = useId();
	return (
		<FieldWrap id={ id } label={ field.label } help={ help || field.help }>
			<textarea
				id={ id }
				className="wee-input wee-input--area"
				rows={ field.rows || 5 }
				value={ typeof value === 'string' ? value : '' }
				onChange={ ( event ) => onChange( event.target.value ) }
			/>
		</FieldWrap>
	);
}

export default TextareaField;
