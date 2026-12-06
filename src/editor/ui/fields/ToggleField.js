/**
 * Boolean content field as a slide toggle.
 */
import { SlideToggle } from '../SlideToggle';

export function ToggleField( { field, value, onChange } ) {
	return (
		<div className="wee-field">
			<SlideToggle label={ field.label } checked={ value === true } onChange={ onChange } help={ field.help } />
		</div>
	);
}

export default ToggleField;
