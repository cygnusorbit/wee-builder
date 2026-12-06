/**
 * Font family for the Style tab (typography group): a select of the global
 * fonts (`var(--wee-font-<slug>)`) and the theme's font families
 * (`var(--wp--preset--font-family--<slug>)`, labelled "Theme"). Stored as
 * the token; "Default" removes it. A value that is not one of the tokens
 * (set elsewhere) is kept and shown as "Custom".
 */
import { __, sprintf } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { useGlobalStyles } from '../../globalStyles/context';
import { tokenValue } from '../../globalStyles/model';

/**
 * Options { value, label } for the font select.
 *
 * @param {Object|null} gs useGlobalStyles() result.
 * @return {Object[]} Options (without the empty "Default").
 */
export function fontOptions( gs ) {
	if ( ! gs ) {
		return [];
	}
	return gs.state.data.fonts
		.map( ( f ) => ( { value: tokenValue( 'fonts', f.slug ), label: f.name } ) )
		.concat(
			gs.theme.fonts.map( ( f ) => ( {
				value: f.value,
				label: sprintf( /* translators: %s: font name */ __( '%s (Theme)', 'wee-builder' ), f.name ),
			} ) )
		);
}

export function FontField( { field, value, onChange, placeholder, indicator } ) {
	const id = useId();
	const options = fontOptions( useGlobalStyles() );
	const current = typeof value === 'string' ? value : '';
	const known = current === '' || options.some( ( o ) => o.value === current );
	const inherited = options.find( ( o ) => o.value === placeholder );
	return (
		<FieldWrap id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<select id={ id } className="wee-select" value={ current } onChange={ ( e ) => onChange( e.target.value ) }>
				<option value="">
					{ inherited
						? sprintf( /* translators: %s: inherited font */ __( 'Default (%s)', 'wee-builder' ), inherited.label )
						: __( 'Default', 'wee-builder' ) }
				</option>
				{ options.map( ( o ) => (
					<option key={ o.value } value={ o.value }>
						{ o.label }
					</option>
				) ) }
				{ known ? null : <option value={ current }>{ __( 'Custom', 'wee-builder' ) }</option> }
			</select>
		</FieldWrap>
	);
}

export default FontField;
