/**
 * Flex layout: display, direction, wrap, justify, align, gap.
 */
import { __ } from '@wordpress/i18n';
import { StyleSelectField, StyleTextField, choices as plain } from './fields';

export default function FlexControl( { style } ) {
	return (
		<>
			<StyleSelectField
				style={ style }
				prop="display"
				label={ __( 'Display', 'wee-builder' ) }
				options={ plain( [ 'block', 'flex', 'inline-flex', 'grid' ] ) }
			/>
			<StyleSelectField
				style={ style }
				prop="flexDirection"
				label={ __( 'Direction', 'wee-builder' ) }
				options={ plain( [ 'row', 'row-reverse', 'column', 'column-reverse' ] ) }
			/>
			<StyleSelectField
				style={ style }
				prop="flexWrap"
				label={ __( 'Wrap', 'wee-builder' ) }
				options={ plain( [ 'nowrap', 'wrap', 'wrap-reverse' ] ) }
			/>
			<StyleSelectField
				style={ style }
				prop="justifyContent"
				label={ __( 'Justify content', 'wee-builder' ) }
				options={ plain( [
					'flex-start',
					'center',
					'flex-end',
					'space-between',
					'space-around',
					'space-evenly',
				] ) }
			/>
			<StyleSelectField
				style={ style }
				prop="alignItems"
				label={ __( 'Align items', 'wee-builder' ) }
				options={ plain( [
					'flex-start',
					'center',
					'flex-end',
					'stretch',
					'baseline',
				] ) }
			/>
			<StyleTextField
				style={ style }
				prop="gap"
				label={ __( 'Gap', 'wee-builder' ) }
				length
			/>
		</>
	);
}
