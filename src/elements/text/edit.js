/**
 * Editor UI for the text element: the paragraph is edited in place, per-device
 * styles are previewed through EditorStyle. The Content tab has no extra
 * settings.
 */
import { __ } from '@wordpress/i18n';
import { useBlockProps, RichText } from '@wordpress/block-editor';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { TEXT_CLASS } from './shared';

const STYLE_GROUPS = [ 'typography', 'color', 'spacing' ];
const ALLOWED_FORMATS = [ 'core/bold', 'core/italic', 'core/link' ];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );

	const blockProps = useBlockProps( {
		className: [
			TEXT_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	return (
		<>
			<WeeInspector
				content={
					<p>
						{ __(
							'Edit the text directly in the page.',
							'wee-builder'
						) }
					</p>
				}
				styleGroups={ STYLE_GROUPS }
				attributes={ attributes }
				setAttributes={ setAttributes }
			/>
			<EditorStyle clientId={ clientId } attributes={ attributes } />
			<RichText
				{ ...blockProps }
				tagName="p"
				identifier="content"
				value={ attributes.content || '' }
				onChange={ ( value ) => setAttributes( { content: value } ) }
				placeholder={ __( 'Write some text…', 'wee-builder' ) }
				aria-label={ __( 'Text', 'wee-builder' ) }
				allowedFormats={ ALLOWED_FORMATS }
			/>
		</>
	);
}
