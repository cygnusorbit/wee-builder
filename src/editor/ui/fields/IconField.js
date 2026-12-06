/**
 * Icon picker: a grid of the icon map (src/editor/icons/lucide.js). The map
 * is trusted static geometry, so it is inserted as SVG markup.
 */
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ICONS, iconLabel } from '../../icons/lucide';

export function IconField( { field, value, onChange } ) {
	const [ query, setQuery ] = useState( '' );
	const q = query.trim().toLowerCase();
	const slugs = Object.keys( ICONS ).filter( ( s ) => ! q || s.includes( q ) );
	return (
		<fieldset className="wee-field wee-icon-field">
			<legend className="wee-field__label">{ field.label }</legend>
			<input
				className="wee-input"
				type="search"
				aria-label={ __( 'Search icons', 'wee-builder' ) }
				value={ query }
				onChange={ ( e ) => setQuery( e.target.value ) }
			/>
			<div className="wee-icon-grid" role="listbox" aria-label={ field.label }>
				{ slugs.map( ( slug ) => (
					<button
						key={ slug }
						type="button"
						role="option"
						aria-selected={ slug === value ? 'true' : 'false' }
						title={ iconLabel( slug ) }
						aria-label={ iconLabel( slug ) }
						className={ 'wee-icon-grid__item' + ( slug === value ? ' is-selected' : '' ) }
						onClick={ () => onChange( slug ) }
					>
						<svg
							viewBox="0 0 24 24"
							width="20"
							height="20"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							aria-hidden="true"
							focusable="false"
							dangerouslySetInnerHTML={ { __html: ICONS[ slug ] } }
						/>
					</button>
				) ) }
			</div>
		</fieldset>
	);
}

export default IconField;
