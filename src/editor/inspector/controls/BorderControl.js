/**
 * Border: width, style, colour, radius.
 */
import { __ } from '@wordpress/i18n';
import { StyleSelectField, StyleTextField, choices } from './fields';
import ColorControl from './ColorControl';

export default function BorderControl( { style } ) {
	const styles = choices( [ 'none', 'solid', 'dashed', 'dotted', 'double' ] );

	return (
		<>
			<StyleTextField
				style={ style }
				prop="borderWidth"
				label={ __( 'Border width', 'wee-builder' ) }
				length
			/>
			<StyleSelectField
				style={ style }
				prop="borderStyle"
				label={ __( 'Border style', 'wee-builder' ) }
				options={ styles }
			/>
			<ColorControl
				style={ style }
				prop="borderColor"
				label={ __( 'Border color', 'wee-builder' ) }
			/>
			<StyleTextField
				style={ style }
				prop="borderRadius"
				label={ __( 'Border radius', 'wee-builder' ) }
				length
			/>
		</>
	);
}
