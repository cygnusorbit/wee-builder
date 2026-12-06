/**
 * Four sides (margin/padding) for the Style tab. Stored as
 * { top, right, bottom, left } with only the filled sides; nothing filled
 * removes the value. "Link values" (a slide toggle) edits all sides at once.
 */
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { SlideToggle } from '../SlideToggle';
import { UNITS, splitLength, joinLength } from './units';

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
		<fieldset className="wee-field wee-box">
			<legend className="wee-field__label">
				<span>{ field.label }</span>
				{ indicator || null }
			</legend>
			<div className="wee-box__sides">
				{ SIDES.map( ( s ) => (
					<label key={ s } className="wee-box__side">
						<input
							className="wee-input"
							type="number"
							inputMode="decimal"
							step="any"
							aria-label={ field.label + ' ' + labels[ s ] }
							placeholder={ splitLength( hint[ s ] ).number }
							value={ splitLength( box[ s ] ).number }
							onChange={ ( e ) => setSide( s, e.target.value ) }
						/>
						<span className="wee-box__caption">{ labels[ s ] }</span>
					</label>
				) ) }
				<select
					className="wee-select"
					aria-label={ field.label + ' ' + __( 'unit', 'wee-builder' ) }
					value={ unit }
					onChange={ ( e ) => changeUnit( e.target.value ) }
				>
					{ UNITS.map( ( u ) => (
						<option key={ u } value={ u }>
							{ u }
						</option>
					) ) }
				</select>
			</div>
			<SlideToggle label={ __( 'Link values', 'wee-builder' ) } checked={ linked } onChange={ setLinked } />
		</fieldset>
	);
}

export default BoxField;
