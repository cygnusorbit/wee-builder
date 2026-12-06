/**
 * Editor UI for the heading: the text is edited in place, the level is chosen
 * in the Content tab, per-device styles are previewed through EditorStyle.
 */
import { __ } from '@wordpress/i18n';
import { useBlockProps, RichText } from '@wordpress/block-editor';
import { SelectControl } from '@wordpress/components';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { LEVELS, safeLevel, headingTag, HEADING_CLASS } from './shared';

const STYLE_GROUPS = [ 'typography', 'color', 'spacing' ];
const ALLOWED_FORMATS = [ 'core/bold', 'core/italic', 'core/link' ];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const level = safeLevel( attributes.level );
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );

	const blockProps = useBlockProps( {
		className: [
			HEADING_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	const content = (
		<SelectControl
			label={ __( 'Heading level', 'wee-builder' ) }
			value={ String( level ) }
			options={ LEVELS.map( ( value ) => ( {
				value: String( value ),
				label: 'H' + value,
			} ) ) }
			onChange={ ( value ) =>
				setAttributes( { level: safeLevel( Number( value ) ) } )
			}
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
			<EditorStyle clientId={ clientId } attributes={ attributes } />
			<RichText
				{ ...blockProps }
				tagName={ headingTag( level ) }
				identifier="content"
				value={ attributes.content || '' }
				onChange={ ( value ) => setAttributes( { content: value } ) }
				placeholder={ __( 'Heading…', 'wee-builder' ) }
				aria-label={ __( 'Heading text', 'wee-builder' ) }
				allowedFormats={ ALLOWED_FORMATS }
			/>
		</>
	);
}
