/**
 * Padding / margin control: four text fields (top, right, bottom, left) and a
 * "Link sides" slide toggle. Writes { top, right, bottom, left } strings with
 * units, e.g. { top: '16px' }; empty sides are left out. Pure numbers are
 * stored as pixels on every change; a local draft keeps the typed text on
 * screen until the field loses focus.
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { BaseControl, TextControl, ToggleControl } from '@wordpress/components';
import { ResetButton } from './fields';
import {
	SIDES,
	cleanBox,
	isUniformBox,
	lengthOnChange,
	normaliseLength,
	parseBox,
} from './units';

export default function SpacingControl( { style, prop, label } ) {
	const own = parseBox( style.get( prop ) );
	const inherited = parseBox( style.inherited( prop ) );
	const [ linkedState, setLinked ] = useState( () => isUniformBox( own ) );
	const [ drafts, setDrafts ] = useState( {} );

	// Never treat a box with different sides as linked: editing one field
	// would overwrite the others.
	const linked = linkedState && isUniformBox( own );

	const sideLabels = {
		top: __( 'Top', 'wee-builder' ),
		right: __( 'Right', 'wee-builder' ),
		bottom: __( 'Bottom', 'wee-builder' ),
		left: __( 'Left', 'wee-builder' ),
	};

	const write = ( box ) => {
		const clean = cleanBox( box );
		if ( clean ) {
			style.set( prop, clean );
		} else {
			style.clear( prop );
		}
	};

	const onSideChange = ( side, text ) => {
		const stored = lengthOnChange( text );
		if ( linked ) {
			setDrafts( { top: text, right: text, bottom: text, left: text } );
			write( { top: stored, right: stored, bottom: stored, left: stored } );
		} else {
			setDrafts( { ...drafts, [ side ]: text } );
			write( { ...own, [ side ]: stored } );
		}
	};

	// Backstop for values stored before this rule existed.
	const onSideBlur = () => {
		setDrafts( {} );
		const next = {};
		let changed = false;
		for ( const side of SIDES ) {
			if ( own[ side ] !== undefined ) {
				next[ side ] = normaliseLength( own[ side ] );
				changed = changed || next[ side ] !== own[ side ];
			}
		}
		if ( changed ) {
			write( next );
		}
	};

	// Turning the link on for different sides makes them all equal to the
	// first side that has a value: an explicit user action.
	const onLinkChange = ( next ) => {
		setLinked( !! next );
		if ( next && ! isUniformBox( own ) ) {
			const first = SIDES.map( ( side ) => own[ side ] ).find(
				( value ) => value !== undefined
			);
			write( { top: first, right: first, bottom: first, left: first } );
		}
	};

	const sideValue = ( side ) =>
		drafts[ side ] !== undefined ? drafts[ side ] : own[ side ] ?? '';

	return (
		<BaseControl __nextHasNoMarginBottom className="wee-spacing-control">
			<div role="group" aria-label={ label }>
				<BaseControl.VisualLabel>{ label }</BaseControl.VisualLabel>
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __( 'Link sides', 'wee-builder' ) }
					checked={ linked }
					onChange={ onLinkChange }
				/>
				<div className="wee-spacing-control__sides">
					{ SIDES.map( ( side ) => (
						<TextControl
							key={ side }
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							// Plain join: "Padding Top" is not one translatable string.
							label={ label + ' ' + sideLabels[ side ] }
							hideLabelFromVision
							value={ sideValue( side ) }
							placeholder={
								sideValue( side ) === ''
									? inherited[ side ] ?? ''
									: ''
							}
							onChange={ ( text ) => onSideChange( side, text ) }
							onBlur={ onSideBlur }
						/>
					) ) }
				</div>
				<ResetButton style={ style } prop={ prop } label={ label } />
			</div>
		</BaseControl>
	);
}
