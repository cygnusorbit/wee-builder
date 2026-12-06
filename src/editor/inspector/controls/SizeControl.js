/**
 * Size: width, max width, minimum height.
 */
import { __ } from '@wordpress/i18n';
import { StyleTextField } from './fields';

export default function SizeControl( { style } ) {
	return (
		<>
			<StyleTextField
				style={ style }
				prop="width"
				label={ __( 'Width', 'wee-builder' ) }
				length
			/>
			<StyleTextField
				style={ style }
				prop="maxWidth"
				label={ __( 'Max width', 'wee-builder' ) }
				length
			/>
			<StyleTextField
				style={ style }
				prop="minHeight"
				label={ __( 'Min height', 'wee-builder' ) }
				length
			/>
		</>
	);
}
