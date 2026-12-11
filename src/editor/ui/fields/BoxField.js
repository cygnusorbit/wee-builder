/**
 * Four sides (margin/padding) for the Style tab, laid out like Elementor:
 * label row with a link icon button (links all sides) and the unit, then a
 * 2x2 grid Top / Right over Bottom / Left. Stored as { top, right, bottom,
 * left } with only the filled sides; nothing filled removes the value.
 */
import { useId, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { chooseIcon } from '../../icons/choose-icons';
import { Dropdown } from './Dropdown';
import { UNITS, splitLength, joinLength } from './units';

// Elementor's four side icons: a dotted box with the edited edge drawn solid.
const SIDE_ICON = {
	top: 'M3.25 4C3.25 3.58579 3.58579 3.25 4 3.25H20C20.4142 3.25 20.75 3.58579 20.75 4C20.75 4.41421 20.4142 4.75 20 4.75H4C3.58579 4.75 3.25 4.41421 3.25 4ZM4 11.25C4.41421 11.25 4.75 11.5858 4.75 12V12.01C4.75 12.4242 4.41421 12.76 4 12.76C3.58579 12.76 3.25 12.4242 3.25 12.01V12C3.25 11.5858 3.58579 11.25 4 11.25ZM20 11.25C20.4142 11.25 20.75 11.5858 20.75 12V12.01C20.75 12.4242 20.4142 12.76 20 12.76C19.5858 12.76 19.25 12.4242 19.25 12.01V12C19.25 11.5858 19.5858 11.25 20 11.25ZM4 19.25C4.41421 19.25 4.75 19.5858 4.75 20V20.01C4.75 20.4242 4.41421 20.76 4 20.76C3.58579 20.76 3.25 20.4242 3.25 20.01V20C3.25 19.5858 3.58579 19.25 4 19.25ZM12 19.25C12.4142 19.25 12.75 19.5858 12.75 20V20.01C12.75 20.4242 12.4142 20.76 12 20.76C11.5858 20.76 11.25 20.4242 11.25 20.01V20C11.25 19.5858 11.5858 19.25 12 19.25ZM20 19.25C20.4142 19.25 20.75 19.5858 20.75 20V20.01C20.75 20.4242 20.4142 20.76 20 20.76C19.5858 20.76 19.25 20.4242 19.25 20.01V20C19.25 19.5858 19.5858 19.25 20 19.25Z',
	right: 'M4 3.25C4.41421 3.25 4.75 3.58579 4.75 4V4.01C4.75 4.42421 4.41421 4.76 4 4.76C3.58579 4.76 3.25 4.42421 3.25 4.01V4C3.25 3.58579 3.58579 3.25 4 3.25ZM12 3.25C12.4142 3.25 12.75 3.58579 12.75 4V4.01C12.75 4.42421 12.4142 4.76 12 4.76C11.5858 4.76 11.25 4.42421 11.25 4.01V4C11.25 3.58579 11.5858 3.25 12 3.25ZM20 3.25C20.4142 3.25 20.75 3.58579 20.75 4V20C20.75 20.4142 20.4142 20.75 20 20.75C19.5858 20.75 19.25 20.4142 19.25 20V4C19.25 3.58579 19.5858 3.25 20 3.25ZM4 11.25C4.41421 11.25 4.75 11.5858 4.75 12V12.01C4.75 12.4242 4.41421 12.76 4 12.76C3.58579 12.76 3.25 12.4242 3.25 12.01V12C3.25 11.5858 3.58579 11.25 4 11.25ZM4 19.25C4.41421 19.25 4.75 19.5858 4.75 20V20.01C4.75 20.4242 4.41421 20.76 4 20.76C3.58579 20.76 3.25 20.4242 3.25 20.01V20C3.25 19.5858 3.58579 19.25 4 19.25ZM12 19.25C12.4142 19.25 12.75 19.5858 12.75 20V20.01C12.75 20.4242 12.4142 20.76 12 20.76C11.5858 20.76 11.25 20.4242 11.25 20.01V20C11.25 19.5858 11.5858 19.25 12 19.25Z',
	bottom: 'M4 3.25C4.41421 3.25 4.75 3.58579 4.75 4V4.01C4.75 4.42421 4.41421 4.76 4 4.76C3.58579 4.76 3.25 4.42421 3.25 4.01V4C3.25 3.58579 3.58579 3.25 4 3.25ZM12 3.25C12.4142 3.25 12.75 3.58579 12.75 4V4.01C12.75 4.42421 12.4142 4.76 12 4.76C11.5858 4.76 11.25 4.42421 11.25 4.01V4C11.25 3.58579 11.5858 3.25 12 3.25ZM20 3.25C20.4142 3.25 20.75 3.58579 20.75 4V4.01C20.75 4.42421 20.4142 4.76 20 4.76C19.5858 4.76 19.25 4.42421 19.25 4.01V4C19.25 3.58579 19.5858 3.25 20 3.25ZM4 11.25C4.41421 11.25 4.75 11.5858 4.75 12V12.01C4.75 12.4242 4.41421 12.76 4 12.76C3.58579 12.76 3.25 12.4242 3.25 12.01V12C3.25 11.5858 3.58579 11.25 4 11.25ZM20 11.25C20.4142 11.25 20.75 11.5858 20.75 12V12.01C20.75 12.4242 20.4142 12.76 20 12.76C19.5858 12.76 19.25 12.4242 19.25 12.01V12C19.25 11.5858 19.5858 11.25 20 11.25ZM3.25 20C3.25 19.5858 3.58579 19.25 4 19.25H20C20.4142 19.25 20.75 19.5858 20.75 20C20.75 20.4142 20.4142 20.75 20 20.75H4C3.58579 20.75 3.25 20.4142 3.25 20Z',
	left: 'M4 3.25C4.41421 3.25 4.75 3.58579 4.75 4V20C4.75 20.4142 4.41421 20.75 4 20.75C3.58579 20.75 3.25 20.4142 3.25 20V4C3.25 3.58579 3.58579 3.25 4 3.25ZM12 3.25C12.4142 3.25 12.75 3.58579 12.75 4V4.01C12.75 4.42421 12.4142 4.76 12 4.76C11.5858 4.76 11.25 4.42421 11.25 4.01V4C11.25 3.58579 11.5858 3.25 12 3.25ZM20 3.25C20.4142 3.25 20.75 3.58579 20.75 4V4.01C20.75 4.42421 20.4142 4.76 20 4.76C19.5858 4.76 19.25 4.42421 19.25 4.01V4C19.25 3.58579 19.5858 3.25 20 3.25ZM20 11.25C20.4142 11.25 20.75 11.5858 20.75 12V12.01C20.75 12.4242 20.4142 12.76 20 12.76C19.5858 12.76 19.25 12.4242 19.25 12.01V12C19.25 11.5858 19.5858 11.25 20 11.25ZM12 19.25C12.4142 19.25 12.75 19.5858 12.75 20V20.01C12.75 20.4242 12.4142 20.76 12 20.76C11.5858 20.76 11.25 20.4242 11.25 20.01V20C11.25 19.5858 11.5858 19.25 12 19.25ZM20 19.25C20.4142 19.25 20.75 19.5858 20.75 20V20.01C20.75 20.4242 20.4142 20.76 20 20.76C19.5858 20.76 19.25 20.4242 19.25 20.01V20C19.25 19.5858 19.5858 19.25 20 19.25Z',
};

export const SideIcon = ( { side } ) => (
	<svg className="wee-box__icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
		<path fillRule="evenodd" clipRule="evenodd" d={ SIDE_ICON[ side ] } />
	</svg>
);

export const SIDES = Object.freeze( [ 'top', 'right', 'bottom', 'left' ] );

const sideLabels = () => ( {
	top: __( 'Top', 'wee-builder' ),
	right: __( 'Right', 'wee-builder' ),
	bottom: __( 'Bottom', 'wee-builder' ),
	left: __( 'Left', 'wee-builder' ),
} );

/**
 * @param {Object} box Sides.
 * @return {Object|null} Box with only non-empty sides, or null.
 */
export function cleanBox( box ) {
	const out = {};
	SIDES.forEach( ( s ) => {
		if ( box && typeof box[ s ] === 'string' && box[ s ] !== '' ) {
			out[ s ] = box[ s ];
		}
	} );
	return Object.keys( out ).length ? out : null;
}

export function BoxField( { field, value, onChange, placeholder, indicator } ) {
	const box = value && typeof value === 'object' ? value : {};
	const hint = placeholder && typeof placeholder === 'object' ? placeholder : {};
	const first = SIDES.map( ( s ) => box[ s ] ).find( Boolean );
	const [ unit, setUnit ] = useState( splitLength( first ).unit || 'px' );
	const [ linked, setLinked ] = useState( false );
	const labels = sideLabels();
	const uid = useId();

	const setSide = ( side, number ) => {
		const v = joinLength( number, unit );
		const next = { ...box };
		( linked ? SIDES : [ side ] ).forEach( ( s ) => {
			next[ s ] = v;
		} );
		onChange( cleanBox( next ) );
	};
	const changeUnit = ( u ) => {
		setUnit( u );
		const next = {};
		SIDES.forEach( ( s ) => {
			const n = splitLength( box[ s ] ).number;
			next[ s ] = n === '' ? '' : joinLength( n, u );
		} );
		onChange( cleanBox( next ) );
	};

	return (
		<fieldset className="wee-field wee-box wee-box--spacing">
			<legend className="wee-field__label">
				<span>{ field.label }</span>
				{ indicator || null }
			</legend>
			<div className="wee-box__bar">
				<button
					type="button"
					role="switch"
					aria-checked={ linked ? 'true' : 'false' }
					className={ 'wee-box__link' + ( linked ? ' is-active' : '' ) }
					title={ __( 'Link values', 'wee-builder' ) }
					aria-label={ __( 'Link values', 'wee-builder' ) }
					onClick={ () => setLinked( ( l ) => ! l ) }
				>
					{ chooseIcon( 'link' ) }
				</button>
			</div>
			<div className="wee-box__sides">
				{ SIDES.map( ( s ) => (
					<div key={ s } className="wee-box__side">
						<label className="wee-box__caption" htmlFor={ uid + s }>{ labels[ s ] }</label>
						<span className="wee-box__cell">
							<SideIcon side={ s } />
							<input
								id={ uid + s }
								className="wee-input"
								type="number"
								inputMode="decimal"
								step="any"
								aria-label={ field.label + ' ' + labels[ s ] }
								placeholder={ splitLength( hint[ s ] ).number }
								value={ splitLength( box[ s ] ).number }
								onChange={ ( e ) => setSide( s, e.target.value ) }
							/>
							<Dropdown
								className="wee-box__unit"
								ariaLabel={ field.label + ' ' + labels[ s ] + ' ' + __( 'unit', 'wee-builder' ) }
								value={ unit }
								onChange={ changeUnit }
								options={ UNITS.map( ( u ) => ( { value: u, label: u } ) ) }
							/>
						</span>
					</div>
				) ) }
			</div>
		</fieldset>
	);
}

export default BoxField;
