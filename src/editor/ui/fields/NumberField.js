/**
 * Number with optional unit label (schema: min, max, step, unit). Stores a
 * number; an empty or invalid entry is not stored.
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';

export function clampNumber( raw, field ) {
	if ( raw === '' || raw === null || raw === undefined ) {
		return null;
	}
	let n = Number( raw );
	if ( ! Number.isFinite( n ) ) {
		return null;
	}
	const step = field.step === undefined ? 1 : field.step;
	if ( Number.isInteger( step ) ) {
		n = Math.round( n );
	}
	if ( typeof field.min === 'number' && n < field.min ) {
		n = field.min;
	}
	if ( typeof field.max === 'number' && n > field.max ) {
		n = field.max;
	}
	return n;
}

export function NumberField( { field, value, onChange } ) {
	const id = useId();
	return (
		<FieldWrap className="wee-field--row" id={ id } label={ field.label } help={ field.help }>
			<span className="wee-number">
				<input
					id={ id }
					className="wee-input"
					type="number"
					inputMode="decimal"
					min={ field.min }
					max={ field.max }
					step={ field.step === undefined ? 1 : field.step }
					value={ typeof value === 'number' ? value : '' }
					onChange={ ( event ) => {
						const n = clampNumber( event.target.value, field );
						if ( n !== null ) {
							onChange( n );
						}
					} }
				/>
				{ field.unit ? <span className="wee-number__unit">{ field.unit }</span> : null }
			</span>
		</FieldWrap>
	);
}

export default NumberField;
