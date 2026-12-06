/**
 * Editor UI for the icon: pick the icon from a list in the Content tab. Size
 * follows the font size (1em), colour follows the text colour.
 */
import { __ } from '@wordpress/i18n';
import { useBlockProps } from '@wordpress/block-editor';
import { SelectControl } from '@wordpress/components';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { ICONS } from './icons';
import { ICON_CLASS, EDITOR_BASE, IconSvg, hasIcon, iconLabel } from './shared';

const STYLE_GROUPS = [ 'typography', 'color', 'spacing' ];

const OPTIONS = [
	{ value: '', label: __( 'None', 'wee-builder' ) },
	...Object.keys( ICONS ).map( ( slug ) => ( {
		value: slug,
		label: iconLabel( slug ),
	} ) ),
];

const PREVIEW_STYLE = { width: '1em', height: '1em' };

export default function Edit( { attributes, setAttributes, clientId } ) {
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );
	const slug = hasIcon( attributes.slug ) ? attributes.slug : '';

	const blockProps = useBlockProps( {
		className: [
			ICON_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	const content = (
		<SelectControl
			label={ __( 'Icon', 'wee-builder' ) }
			value={ slug }
			options={ OPTIONS }
			onChange={ ( value ) => setAttributes( { slug: value } ) }
			__nextHasNoMarginBottom
			__next40pxDefaultSize
		/>
	);

	return (
		<>
			<WeeInspector
				content={ content }
				styleGroups={ STYLE_GROUPS }
				attributes={ attributes }
				setAttributes={ setAttributes }
			/>
			<EditorStyle
				clientId={ clientId }
				attributes={ attributes }
				base={ EDITOR_BASE }
			/>
			<span { ...blockProps }>
				<IconSvg slug={ slug } style={ PREVIEW_STYLE } />
			</span>
		</>
	);
}
