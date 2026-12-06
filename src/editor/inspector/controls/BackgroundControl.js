/**
 * Background: colour (palette or custom value).
 */
import { __ } from '@wordpress/i18n';
import ColorControl from './ColorControl';

export default function BackgroundControl( { style } ) {
	return (
		<ColorControl
			style={ style }
			prop="backgroundColor"
			label={ __( 'Background color', 'wee-builder' ) }
		/>
	);
}
