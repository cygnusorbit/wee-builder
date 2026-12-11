/**
 * Single-line text (also used for url fields with inputType="url").
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';

export function TextField( { field, value, onChange, inputType = 'text', placeholder, indicator } ) {
	const id = useId();
	return (
		<FieldWrap id={ id } label={ field.label } help={ field.help } indicator={ indicator } className={ indicator ? 'wee-field--row' : '' }>
			<input
				id={ id }
				className="wee-input"
				type={ inputType }
				value={ typeof value === 'string' ? value : '' }
				placeholder={ placeholder || field.placeholder || '' }
				onChange={ ( event ) => onChange( event.target.value ) }
			/>
		</FieldWrap>
	);
}

export default TextField;
