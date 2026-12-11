/**
 * Percent box for a 0..1 CSS number (opacity): the user types 0-100 with a "%"
 * suffix, the stored value is the CSS number ("0.5"). Empty clears the value;
 * the inherited value shows as the placeholder.
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';

const round = ( n ) => Math.round( n * 10000 ) / 10000;

export function toPercent( value ) {
	if ( value === undefined || value === null || value === '' ) {
		return '';
	}
	const n = Number( value );
	return Number.isFinite( n ) ? round( n * 100 ) : '';
}

export function fromPercent( raw ) {
	if ( raw === '' || raw === null || raw === undefined ) {
		return '';
	}
	const n = Number( raw );
	if ( ! Number.isFinite( n ) ) {
		return '';
	}
	return String( round( Math.min( 100, Math.max( 0, n ) ) / 100 ) );
}

export function PercentField( { field, value, onChange, indicator, placeholder } ) {
	const id = useId();
	const ph = toPercent( placeholder );
	return (
		<FieldWrap className="wee-field--row" id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<span className="wee-number wee-percent">
				<input
					id={ id }
					className="wee-input"
					type="number"
					min="0"
					max="100"
					step="1"
					placeholder={ ph === '' ? undefined : String( ph ) }
					value={ toPercent( value ) }
					onChange={ ( e ) => onChange( fromPercent( e.target.value ) ) }
				/>
				<span className="wee-number__unit">%</span>
			</span>
		</FieldWrap>
	);
}

export default PercentField;
