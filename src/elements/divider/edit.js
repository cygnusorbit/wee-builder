/**
 * Editor UI for the divider: a horizontal rule. Colour comes from the text
 * colour (the line is currentColor), spacing from the Spacing group.
 */
import { __ } from '@wordpress/i18n';
import { useBlockProps } from '@wordpress/block-editor';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { DIVIDER_CLASS, EDITOR_BASE } from './shared';

const STYLE_GROUPS = [ 'color', 'size', 'spacing' ];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );

	const blockProps = useBlockProps( {
		className: [
			DIVIDER_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	const content = (
		<p>
			{ __(
				'The line uses the text colour; change it in the Style tab.',
				'wee-builder'
			) }
		</p>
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
			<hr { ...blockProps } />
		</>
	);
}
