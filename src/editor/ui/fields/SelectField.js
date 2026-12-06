/**
 * A select from `field.options` ([{ value, label }], see support/config.js).
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { normalizeOptions } from '../../support/config';

export function SelectField( { field, value, onChange, indicator, placeholder } ) {
	const id = useId();
	const options = normalizeOptions( field.options );
	const current = value === undefined || value === null ? '' : String( value );
	const known = options.some( ( o ) => o.value === current );
	return (
		<FieldWrap id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<select id={ id } className="wee-select" value={ current } onChange={ ( event ) => onChange( event.target.value ) }>
				{ ! known ? <option value={ current }>{ placeholder || current || '—' }</option> : null }
				{ options.map( ( o ) => (
					<option key={ o.value } value={ o.value }>
						{ o.label }
					</option>
				) ) }
			</select>
		</FieldWrap>
	);
}

export default SelectField;
