/**
 * Small field components shared by the style controls. Every field reads the
 * current device's value, shows the inherited value as its placeholder when
 * the device has none, and offers a Reset button when it does.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { lengthOnChange, normaliseLength } from './units';

export const asText = ( value ) => {
	if ( typeof value === 'string' ) {
		return value;
	}
	return typeof value === 'number' ? String( value ) : '';
};

export const isSet = ( value ) =>
	value !== undefined && value !== null && value !== '';

/**
 * Select options for CSS keyword values, with translated labels.
 *
 * @param {string[]} values CSS keywords.
 * @return {Array} Options { label, value }.
 */
export function choices( values ) {
	const labels = {
		none: __( 'None', 'wee-builder' ),
		solid: __( 'Solid', 'wee-builder' ),
		dashed: __( 'Dashed', 'wee-builder' ),
		dotted: __( 'Dotted', 'wee-builder' ),
		double: __( 'Double', 'wee-builder' ),
		block: __( 'Block', 'wee-builder' ),
		flex: __( 'Flex', 'wee-builder' ),
		'inline-flex': __( 'Inline flex', 'wee-builder' ),
		grid: __( 'Grid', 'wee-builder' ),
		row: __( 'Row', 'wee-builder' ),
		'row-reverse': __( 'Row reverse', 'wee-builder' ),
		column: __( 'Column', 'wee-builder' ),
		'column-reverse': __( 'Column reverse', 'wee-builder' ),
		nowrap: __( 'No wrap', 'wee-builder' ),
		wrap: __( 'Wrap', 'wee-builder' ),
		'wrap-reverse': __( 'Wrap reverse', 'wee-builder' ),
		'flex-start': __( 'Start', 'wee-builder' ),
		center: __( 'Center', 'wee-builder' ),
		'flex-end': __( 'End', 'wee-builder' ),
		'space-between': __( 'Space between', 'wee-builder' ),
		'space-around': __( 'Space around', 'wee-builder' ),
		'space-evenly': __( 'Space evenly', 'wee-builder' ),
		stretch: __( 'Stretch', 'wee-builder' ),
		baseline: __( 'Baseline', 'wee-builder' ),
	};
	return values.map( ( value ) => ( { label: labels[ value ] || value, value } ) );
}

export function ResetButton( { style, prop, label } ) {
	if ( ! isSet( style.get( prop ) ) ) {
		return null;
	}
	return (
		<Button
			variant="tertiary"
			size="small"
			className="wee-inspector-reset"
			aria-label={ sprintf(
				/* translators: %s: name of the style setting. */
				__( 'Reset %s', 'wee-builder' ),
				label || prop
			) }
			onClick={ () => style.clear( prop ) }
		>
			{ __( 'Reset', 'wee-builder' ) }
		</Button>
	);
}

/**
 * Free text field. With `length`, a pure number is stored as pixels on every
 * change ('16' -> '16px'); a local draft keeps what the user typed on screen
 * until the field loses focus.
 */
export function StyleTextField( { style, prop, label, length = false } ) {
	const [ draft, setDraft ] = useState( null );
	const own = asText( style.get( prop ) );
	const inherited = asText( style.inherited( prop ) );
	const shown = draft !== null ? draft : own;

	const onChange = ( next ) => {
		setDraft( next );
		style.set( prop, length ? lengthOnChange( next ) : next );
	};

	// Backstop for values stored before this rule existed.
	const onBlur = () => {
		setDraft( null );
		if ( ! length ) {
			return;
		}
		const next = normaliseLength( own );
		if ( next !== '' && next !== own ) {
			style.set( prop, next );
		}
	};

	return (
		<div className="wee-inspector-field">
			<TextControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ label }
				value={ shown }
				placeholder={ shown === '' ? inherited : '' }
				onChange={ onChange }
				onBlur={ onBlur }
			/>
			<ResetButton style={ style } prop={ prop } label={ label } />
		</div>
	);
}

/**
 * Select field. The first option means "not set on this device".
 */
export function StyleSelectField( { style, prop, label, options } ) {
	const own = asText( style.get( prop ) );
	const inherited = asText( style.inherited( prop ) );
	const emptyLabel = inherited
		? sprintf(
				/* translators: %s: inherited value from a larger device. */
				__( 'Inherited: %s', 'wee-builder' ),
				inherited
		  )
		: __( 'Default', 'wee-builder' );

	return (
		<div className="wee-inspector-field">
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ label }
				value={ own }
				options={ [ { label: emptyLabel, value: '' }, ...options ] }
				onChange={ ( next ) => style.set( prop, next ) }
			/>
			<ResetButton style={ style } prop={ prop } label={ label } />
		</div>
	);
}
