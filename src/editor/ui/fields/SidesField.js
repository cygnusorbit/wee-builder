/**
 * Border width / border radius (Elementor v4): one length with its unit and a
 * button that adjusts every side (corner) on its own. Stored as CSS
 * shorthand ("2px", "1px 2px 3px 4px"). A value this field cannot split
 * (var(), calc()) is shown as text and left alone until it is edited.
 */
import { useId, useState } from '@wordpress/element';
import { createElement } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { UNITS, splitLength, joinLength } from './units';
import { Dropdown } from './Dropdown';
import { parseSides, joinSides, isUniform, EMPTY_SIDES } from '../../style/sides';

const KEYS = [ 't', 'r', 'b', 'l' ];

const sideIcon = ( corners ) =>
	createElement(
		'svg',
		{ xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', 'aria-hidden': true, focusable: 'false' },
		corners
			? [ createElement( 'path', { key: 'a', d: 'M2.5 6V4.5a2 2 0 0 1 2-2H6M10 2.5h1.5a2 2 0 0 1 2 2V6M13.5 10v1.5a2 2 0 0 1-2 2H10M6 13.5H4.5a2 2 0 0 1-2-2V10' } ) ]
			: [ createElement( 'rect', { key: 'a', x: 3.5, y: 3.5, width: 9, height: 9, rx: 1, strokeDasharray: '2 2' } ), createElement( 'path', { key: 'b', d: 'M3.5 3.5h9' } ) ]
	);

export function SidesField( { field, value, onChange, placeholder, indicator } ) {
	const id = useId();
	const units = Array.isArray( field.units ) && field.units.length ? field.units : UNITS;
	const corners = !! field.corners;
	const sides = parseSides( value );
	const hint = parseSides( placeholder ) || EMPTY_SIDES;
	const [ open, setOpen ] = useState( () => !! sides && ! isUniform( sides ) );

	const names = corners
		? { t: __( 'Top left', 'wee-builder' ), r: __( 'Top right', 'wee-builder' ), b: __( 'Bottom right', 'wee-builder' ), l: __( 'Bottom left', 'wee-builder' ) }
		: { t: __( 'Top', 'wee-builder' ), r: __( 'Right', 'wee-builder' ), b: __( 'Bottom', 'wee-builder' ), l: __( 'Left', 'wee-builder' ) };
	const order = corners ? [ 't', 'r', 'l', 'b' ] : KEYS;

	if ( ! sides ) {
		return (
			<div className="wee-field wee-sides">
				<div className="wee-sides__head">
					<label className="wee-field__label" htmlFor={ id }>
						<span>{ field.label }</span>
						{ indicator || null }
					</label>
					<input id={ id } className="wee-input wee-sides__raw" type="text" spellCheck="false" value={ String( value ) } onChange={ ( e ) => onChange( e.target.value ) } />
				</div>
			</div>
		);
	}

	const firstSet = KEYS.map( ( k ) => sides[ k ] ).find( Boolean ) || KEYS.map( ( k ) => hint[ k ] ).find( Boolean );
	const unit = splitLength( firstSet, units ).unit || units[ 0 ];
	const number = ( v ) => splitLength( v, units ).number;

	const setSide = ( key, text ) => {
		const next = { ...sides };
		( open ? [ key ] : KEYS ).forEach( ( k ) => {
			next[ k ] = joinLength( text, unit );
		} );
		onChange( joinSides( next ) );
	};
	const setUnit = ( u ) => {
		const next = {};
		KEYS.forEach( ( k ) => {
			const n = number( sides[ k ] );
			next[ k ] = n === '' ? '' : joinLength( n, u );
		} );
		onChange( joinSides( next ) );
	};
	const label = corners ? __( 'Adjust corners', 'wee-builder' ) : __( 'Adjust borders', 'wee-builder' );

	return (
		<div className="wee-field wee-sides">
			<div className="wee-sides__head">
				<label className="wee-field__label" htmlFor={ id }>
					<span>{ field.label }</span>
					{ indicator || null }
				</label>
				<span className="wee-sides__ctl">
					<span className="wee-sides__box">
						<input
							id={ id }
							className="wee-sides__input"
							type="number"
							inputMode="decimal"
							step="any"
							min={ field.min }
							placeholder={ number( hint.t ) }
							value={ number( sides.t ) }
							onChange={ ( e ) => setSide( 't', e.target.value ) }
						/>
						<Dropdown className="wee-sides__unit" ariaLabel={ field.label + ' ' + __( 'unit', 'wee-builder' ) } value={ unit } onChange={ setUnit } options={ units.map( ( u ) => ( { value: u, label: u } ) ) } />
					</span>
					<button
						type="button"
						role="switch"
						aria-checked={ open ? 'true' : 'false' }
						className={ 'wee-box__link wee-sides__toggle' + ( open ? ' is-active' : '' ) }
						title={ label }
						aria-label={ label }
						onClick={ () => setOpen( ( o ) => ! o ) }
					>
						{ sideIcon( corners ) }
					</button>
				</span>
			</div>
			{ open ? (
				<div className="wee-box__sides wee-sides__grid">
					{ order.map( ( k ) => (
						<label key={ k } className="wee-box__side">
							<input
								className="wee-input"
								type="number"
								inputMode="decimal"
								step="any"
								min={ field.min }
								aria-label={ field.label + ' ' + names[ k ] }
								placeholder={ number( hint[ k ] ) }
								value={ number( sides[ k ] ) }
								onChange={ ( e ) => setSide( k, e.target.value ) }
							/>
							<span className="wee-box__caption">{ names[ k ] }</span>
						</label>
					) ) }
				</div>
			) : null }
		</div>
	);
}

export default SidesField;
