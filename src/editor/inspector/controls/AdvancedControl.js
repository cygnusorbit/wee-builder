/**
 * Advanced tab: hide on device (slide toggles), CSS ID and extra CSS classes.
 * Writes attributes.weeAdvanced: { hideOn: [...], cssId, cssClass }.
 */
import { __ } from '@wordpress/i18n';
import { TextControl, ToggleControl } from '@wordpress/components';
import { sanitizeCssId } from './units';

const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

function readAdvanced( attributes ) {
	const value = attributes ? attributes.weeAdvanced : undefined;
	return value && typeof value === 'object' && ! Array.isArray( value )
		? value
		: {};
}

function readHideOn( advanced ) {
	return Array.isArray( advanced.hideOn )
		? DEVICES.filter( ( device ) => advanced.hideOn.includes( device ) )
		: [];
}

export default function AdvancedControl( { attributes, setAttributes } ) {
	const advanced = readAdvanced( attributes );
	const hideOn = readHideOn( advanced );

	// Empty values remove their key so saved markup stays clean.
	const update = ( key, value ) => {
		const next = { ...advanced };
		const empty = Array.isArray( value ) ? value.length === 0 : value === '';
		if ( empty ) {
			delete next[ key ];
		} else {
			next[ key ] = value;
		}
		setAttributes( { weeAdvanced: next } );
	};

	const toggle = ( device, on ) => {
		const without = hideOn.filter( ( item ) => item !== device );
		const next = on ? [ ...without, device ] : without;
		update( 'hideOn', DEVICES.filter( ( item ) => next.includes( item ) ) );
	};

	const labels = {
		desktop: __( 'Hide on desktop', 'wee-builder' ),
		tablet: __( 'Hide on tablet', 'wee-builder' ),
		mobile: __( 'Hide on mobile', 'wee-builder' ),
	};

	return (
		<>
			{ DEVICES.map( ( device ) => (
				<ToggleControl
					key={ device }
					__nextHasNoMarginBottom
					label={ labels[ device ] }
					checked={ hideOn.includes( device ) }
					onChange={ ( on ) => toggle( device, !! on ) }
				/>
			) ) }
			<TextControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'CSS ID', 'wee-builder' ) }
				help={ __(
					'Letters, numbers, hyphens and underscores only.',
					'wee-builder'
				) }
				value={ typeof advanced.cssId === 'string' ? advanced.cssId : '' }
				onChange={ ( text ) => update( 'cssId', sanitizeCssId( text ) ) }
			/>
			<TextControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Additional CSS classes', 'wee-builder' ) }
				help={ __( 'Separate multiple classes with spaces.', 'wee-builder' ) }
				value={
					typeof advanced.cssClass === 'string' ? advanced.cssClass : ''
				}
				onChange={ ( text ) => update( 'cssClass', text ) }
			/>
		</>
	);
}
