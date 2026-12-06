/**
 * Color: a text input (hex, rgb(), hsl(), var(--wee-*), named) and a native
 * swatch (input type=color, hex only) that fills the text. Below them, the
 * global colours (and theme colours) as clickable swatches that apply
 * `var(--wee-color-<slug>)` (P4a); a token value shows its colour in the
 * native swatch.
 */
import { __ } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { useGlobalStyles } from '../../globalStyles/context';
import { GlobalSwatches, colorSwatches, resolveColor } from './GlobalSwatches';

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function toSwatch( value ) {
	if ( typeof value !== 'string' || ! HEX.test( value.trim() ) ) {
		return '#000000';
	}
	const v = value.trim().toLowerCase();
	return v.length === 4 ? '#' + v[ 1 ] + v[ 1 ] + v[ 2 ] + v[ 2 ] + v[ 3 ] + v[ 3 ] : v;
}

export function ColorField( { field, value, onChange, placeholder, indicator } ) {
	const id = useId();
	const text = typeof value === 'string' ? value : '';
	const swatches = colorSwatches( useGlobalStyles() );
	return (
		<FieldWrap id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<span className="wee-color">
				<input
					className="wee-color__swatch"
					type="color"
					aria-label={ field.label + ' ' + __( 'swatch', 'wee-builder' ) }
					value={ toSwatch( resolveColor( swatches, text || placeholder || '' ) ) }
					onChange={ ( e ) => onChange( e.target.value ) }
				/>
				<input
					id={ id }
					className="wee-input"
					type="text"
					spellCheck="false"
					placeholder={ placeholder || '#' }
					value={ text }
					onChange={ ( e ) => onChange( e.target.value ) }
				/>
			</span>
			<GlobalSwatches value={ text } onChange={ onChange } swatches={ swatches } />
		</FieldWrap>
	);
}

export default ColorField;
