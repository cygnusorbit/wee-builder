/**
 * Typography: font size, weight, line height, letter spacing, alignment.
 */
import { __ } from '@wordpress/i18n';
import { StyleSelectField, StyleTextField } from './fields';

export default function TypographyControl( { style } ) {
	const weights = [ '100', '200', '300', '400', '500', '600', '700', '800', '900' ].map(
		( value ) => ( { label: value, value } )
	);
	const alignments = [
		{ label: __( 'Left', 'wee-builder' ), value: 'left' },
		{ label: __( 'Center', 'wee-builder' ), value: 'center' },
		{ label: __( 'Right', 'wee-builder' ), value: 'right' },
		{ label: __( 'Justify', 'wee-builder' ), value: 'justify' },
	];

	return (
		<>
			<StyleTextField
				style={ style }
				prop="fontSize"
				label={ __( 'Font size', 'wee-builder' ) }
				length
			/>
			<StyleSelectField
				style={ style }
				prop="fontWeight"
				label={ __( 'Font weight', 'wee-builder' ) }
				options={ weights }
			/>
			<StyleTextField
				style={ style }
				prop="lineHeight"
				label={ __( 'Line height', 'wee-builder' ) }
			/>
			<StyleTextField
				style={ style }
				prop="letterSpacing"
				label={ __( 'Letter spacing', 'wee-builder' ) }
				length
			/>
			<StyleSelectField
				style={ style }
				prop="textAlign"
				label={ __( 'Text align', 'wee-builder' ) }
				options={ alignments }
			/>
		</>
	);
}
