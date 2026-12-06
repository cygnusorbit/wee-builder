/**
 * Editor UI for the spacer: an empty box. The height is the Min height field
 * of the Size group (per device); 40px applies until one is set.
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
import { SPACER_CLASS, EDITOR_BASE } from './shared';

const STYLE_GROUPS = [ 'size', 'spacing' ];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );

	const blockProps = useBlockProps( {
		className: [
			SPACER_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	const content = (
		<p>
			{ __(
				'Set the height with Min height in the Style tab (40px by default).',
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
			<div { ...blockProps } aria-hidden="true" />
		</>
	);
}
