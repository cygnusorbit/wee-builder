/**
 * A select from `field.options` ([{ value, label }], see support/config.js).
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { Dropdown } from './Dropdown';
import { normalizeOptions } from '../../support/config';

export function SelectField( { field, value, onChange, indicator, placeholder } ) {
	const id = useId();
	const options = normalizeOptions( field.options );
	const current = value === undefined || value === null ? '' : String( value );
	const known = options.some( ( o ) => o.value === current );
	return (
		<FieldWrap className="wee-field--row" id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<Dropdown id={ id } value={ current } onChange={ onChange } options={ known ? options : [ { value: current, label: placeholder || current || '—' }, ...options ] } />
		</FieldWrap>
	);
}

export default SelectField;
