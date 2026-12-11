/**
 * Segmented choice (Elementor's "choose" control): a row of buttons, one
 * pressed. Each option is { value, label, icon? }; with an icon the label is
 * the accessible name and tooltip. `field.extra` adds a trailing chevron menu
 * for less common values (display: inline-block, inline-flex ...). Pressing
 * the active option clears it (empty value).
 */
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { Dropdown } from './Dropdown';
import { chooseIcon } from '../../icons/choose-icons';
import { normalizeOptions } from '../../support/config';

export function ChooseField( { field, value, onChange, indicator, placeholder } ) {
	const id = useId();
	const options = normalizeOptions( field.options ).filter( ( o ) => o.value !== '' );
	const extra = normalizeOptions( field.extra ).filter( ( o ) => o.value !== '' );
	const current = value === undefined || value === null ? '' : String( value );
	const shown = current === '' && placeholder ? String( placeholder ) : current;
	const inExtra = extra.some( ( o ) => o.value === current );
	const icons = field.icons || {};
	return (
		<FieldWrap className="wee-field--block" id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<div className={ 'wee-choose' + ( current === '' ? ' is-inherited' : '' ) } role="group" aria-label={ field.label }>
				{ options.map( ( o ) => {
					const on = shown === o.value;
					const icon = chooseIcon( icons[ o.value ] );
					return (
						<button
							key={ o.value }
							type="button"
							className={ 'wee-choose__btn' + ( on ? ' is-active' : '' ) }
							aria-pressed={ on ? 'true' : 'false' }
							title={ o.label }
							aria-label={ icon ? o.label : undefined }
							onClick={ () => onChange( current === o.value ? '' : o.value ) }
						>
							{ icon || o.label }
						</button>
					);
				} ) }
				{ extra.length ? (
					<span className={ 'wee-choose__more' + ( inExtra ? ' is-active' : '' ) }>
						<Dropdown
							bare
							className="wee-choose__select"
							ariaLabel={ field.label + ' — more' }
							value={ inExtra ? current : '' }
							onChange={ onChange }
							options={ [ { value: '', label: inExtra ? '—' : '⋯' }, ...extra ] }
						/>
						{ chooseIcon( 'chevron' ) }
					</span>
				) : null }
			</div>
		</FieldWrap>
	);
}

export default ChooseField;
