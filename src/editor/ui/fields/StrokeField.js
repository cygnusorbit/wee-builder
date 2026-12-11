/**
 * Text stroke (Elementor look): a "Text stroke +" row; adding it reveals
 * Stroke width and Stroke color, the minus removes it. Stored as the CSS
 * -webkit-text-stroke shorthand ("1px #000000").
 */
import { __ } from '@wordpress/i18n';
import { uiIcon } from '../../icons/ui-icons';
import { DimensionField } from './DimensionField';
import { ColorField } from './ColorField';

const STROKE = /^\s*(-?\d*\.?\d+)(px|em|rem)?\s+(\S.*?)\s*$/;

export function parseStroke( value ) {
	const m = typeof value === 'string' ? STROKE.exec( value ) : null;
	return m ? { width: m[ 1 ] + ( m[ 2 ] || 'px' ), color: m[ 3 ] } : null;
}

export function StrokeField( { field, value, onChange, indicator } ) {
	const stroke = parseStroke( value );
	const set = ( next ) => onChange( next.width + ' ' + next.color );
	return (
		<fieldset className="wee-field wee-stroke">
			<div className="wee-layers__head">
				<legend className="wee-field__label"><span>{ field.label }</span>{ indicator || null }</legend>
				{ stroke ? (
					<button type="button" className="wee-icon-button wee-layers__add wee-stroke__remove" aria-label={ __( 'Remove text stroke', 'wee-builder' ) } onClick={ () => onChange( '' ) }>
						{ uiIcon( 'close' ) }
					</button>
				) : (
					<button type="button" className="wee-icon-button wee-layers__add" aria-label={ __( 'Add text stroke', 'wee-builder' ) } onClick={ () => onChange( '1px #000000' ) }>
						{ uiIcon( 'plus' ) }
					</button>
				) }
			</div>
			{ stroke ? (
				<div className="wee-stroke__body">
					<DimensionField field={ { key: 'strokeWidth', label: __( 'Stroke width', 'wee-builder' ), type: 'dimension', units: [ 'px', 'em', 'rem' ], min: 0 } } value={ stroke.width } onChange={ ( v ) => set( { ...stroke, width: v || '1px' } ) } />
					<ColorField field={ { key: 'strokeColor', label: __( 'Stroke color', 'wee-builder' ) } } value={ stroke.color } onChange={ ( v ) => set( { ...stroke, color: v || '#000000' } ) } />
				</div>
			) : null }
		</fieldset>
	);
}

export default StrokeField;
