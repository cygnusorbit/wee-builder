/**
 * A CSS length for the Style tab: number + unit select, stored as a string
 * ("24px"). Unitless fields (line-height, font-weight-like) pass units [''].
 * Empty removes the value for the current device.
 *
 * With `field.presets === 'sizes'` (font size) the global sizes and the
 * theme's font sizes are offered as buttons that apply the token
 * (`var(--wee-size-<slug>)`); a token value leaves the number empty.
 */
import { useId } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { FieldWrap } from './FieldWrap';
import { SideIcon } from './BoxField';
import { Dropdown } from './Dropdown';
import { UNITS, splitLength, joinLength } from './units';
import { useGlobalStyles } from '../../globalStyles/context';
import { tokenValue } from '../../globalStyles/model';

/**
 * Size presets { value, label, title } from the global and theme sizes.
 *
 * @param {Object|null} gs useGlobalStyles() result.
 * @return {Object[]} Presets.
 */
export function sizePresets( gs ) {
	if ( ! gs ) {
		return [];
	}
	return gs.state.data.sizes
		.map( ( s ) => ( { value: tokenValue( 'sizes', s.slug ), label: s.name, title: s.name + ' (' + s.value + ')' } ) )
		.concat(
			gs.theme.sizes.map( ( s ) => ( {
				value: s.value,
				label: s.name,
				title: sprintf( /* translators: %s: size name */ __( '%s (Theme)', 'wee-builder' ), s.name ),
			} ) )
		);
}

function SizePresets( { value, onChange } ) {
	const presets = sizePresets( useGlobalStyles() );
	if ( ! presets.length ) {
		return null;
	}
	return (
		<div className="wee-size-presets" role="group" aria-label={ __( 'Global sizes', 'wee-builder' ) }>
			{ presets.map( ( s ) => (
				<button
					key={ s.value }
					type="button"
					className={ 'wee-chip' + ( value === s.value ? ' is-selected' : '' ) }
					aria-pressed={ value === s.value ? 'true' : 'false' }
					title={ s.title }
					onClick={ () => onChange( value === s.value ? '' : s.value ) }
				>
					{ s.label }
				</button>
			) ) }
		</div>
	);
}

export function DimensionField( { field, value, onChange, placeholder, indicator } ) {
	const id = useId();
	const units = Array.isArray( field.units ) && field.units.length ? field.units : UNITS;
	const parts = splitLength( value, units );
	const hint = splitLength( placeholder, units );
	return (
		<FieldWrap className={ field.half ? 'wee-field--half' : 'wee-field--row' } id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<span className="wee-dimension">
				{ field.sideIcon ? <SideIcon side={ field.sideIcon } /> : null }
				<input
					id={ id }
					className="wee-input"
					type="number"
					inputMode="decimal"
					step="any"
					min={ field.min }
					placeholder={ hint.number }
					value={ parts.number }
					onChange={ ( e ) => onChange( joinLength( e.target.value, parts.unit ) ) }
				/>
				{ units.length > 1 || units[ 0 ] !== '' ? (
					<Dropdown
						className="wee-dimension__unit"
						ariaLabel={ field.label + ' ' + __( 'unit', 'wee-builder' ) }
						value={ parts.unit }
						onChange={ ( v ) => onChange( joinLength( parts.number, v ) ) }
						options={ units.map( ( u ) => ( { value: u, label: u || '—' } ) ) }
					/>
				) : null }
			</span>
			{ field.presets === 'sizes' ? <SizePresets value={ value } onChange={ onChange } /> : null }
		</FieldWrap>
	);
}

export default DimensionField;
