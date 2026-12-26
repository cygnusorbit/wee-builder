/**
 * Icon picker: a grid of the icon map (src/editor/icons/lucide.js). The map
 * is trusted static geometry, so it is inserted as SVG markup.
 */
import { useContext, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ICONS, iconLabel } from '../../icons/lucide';
import { EditorContext } from '../../store/context';
import { IconLibrary, FaIcon, CustomIcon, findCustomIcon, iconSetOf, useIconSet } from './IconLibrary';

export function IconField( { field, value, onChange } ) {
	const [ query, setQuery ] = useState( '' );
	const q = query.trim().toLowerCase();
	const slugs = Object.keys( ICONS ).filter( ( s ) => ! q || s.includes( q ) );
	// wee-patch-1317: the chosen Font Awesome icon leads the grid; "More Icon" opens the rest.
	const [ open, setOpen ] = useState( false );
	const config = useContext( EditorContext )?.config; // wee-patch-1319
	const baseUrl = config?.iconsUrl || '';
	const custom = config?.customIcons || [];
	const own = findCustomIcon( custom, value ); // wee-patch-1318
	const chosenSet = iconSetOf( value );
	const chosen = useIconSet( baseUrl, chosenSet ).icons?.[ String( value ).replace( 'fa-' + chosenSet + '-', '' ) ];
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
				{ chosen && ! q && (
					<button type="button" role="option" aria-selected="true" title={ iconLabel( value ) } aria-label={ iconLabel( value ) } className="wee-icon-grid__item is-selected">
						<FaIcon d={ chosen } size={ 20 } />
					</button>
				) }
				{ own && ! q && (
					<button type="button" role="option" aria-selected="true" title={ iconLabel( own.name ) } aria-label={ iconLabel( own.name ) } className="wee-icon-grid__item is-selected">
						<CustomIcon icon={ own } size={ 20 } />
					</button>
				) }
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
			{ baseUrl && (
				<button type="button" className="wee-button wee-icon-field__more" onClick={ () => setOpen( true ) }>
					{ __( 'More Icon', 'wee-builder' ) }
				</button>
			) }
			{ open && (
				<IconLibrary
					baseUrl={ baseUrl }
					custom={ custom }
					value={ value }
					onSelect={ ( slug ) => {
						onChange( slug );
						setOpen( false );
					} }
					onClose={ () => setOpen( false ) }
				/>
			) }
		</fieldset>
	);
}

export default IconField;
