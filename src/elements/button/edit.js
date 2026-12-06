/**
 * Editor UI for the button: the label is edited in place (no formatting),
 * the link settings live in the Content tab.
 */
import { __ } from '@wordpress/i18n';
import { useBlockProps, RichText } from '@wordpress/block-editor';
import { TextControl, ToggleControl } from '@wordpress/components';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { safeHref } from './safeHref';
import { safeRel, BUTTON_CLASS } from './shared';

const STYLE_GROUPS = [ 'typography', 'color', 'spacing', 'background', 'border' ];

// Editor-only mirror of the .wee-button rule in assets/frontend.css.
const BASE =
	'display:inline-block;box-sizing:border-box;text-decoration:none;cursor:pointer;padding:.5em 1em';

export default function Edit( { attributes, setAttributes, clientId } ) {
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );
	const url = typeof attributes.url === 'string' ? attributes.url : '';
	const opensInNewTab = attributes.target === '_blank';
	const urlRejected = url.trim() !== '' && safeHref( url ) === '';

	const blockProps = useBlockProps( {
		className: [
			BUTTON_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	const content = (
		<>
			<TextControl
				label={ __( 'Button URL', 'wee-builder' ) }
				value={ url }
				onChange={ ( value ) => setAttributes( { url: value } ) }
				help={
					urlRejected
						? __(
								'This kind of link is not allowed and will be left out.',
								'wee-builder'
						  )
						: undefined
				}
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			<ToggleControl
				label={ __( 'Open in new tab', 'wee-builder' ) }
				checked={ opensInNewTab }
				onChange={ ( value ) =>
					setAttributes( {
						target: value ? '_blank' : undefined,
						rel: safeRel( attributes.rel, value ? '_blank' : undefined ),
					} )
				}
				__nextHasNoMarginBottom
			/>
			<TextControl
				label={ __( 'Link rel', 'wee-builder' ) }
				value={ typeof attributes.rel === 'string' ? attributes.rel : '' }
				onChange={ ( value ) => setAttributes( { rel: value } ) }
				help={
					opensInNewTab
						? __(
								'noopener and noreferrer are always added for a new tab.',
								'wee-builder'
						  )
						: undefined
				}
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
		</>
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
				base={ BASE }
			/>
			<RichText
				{ ...blockProps }
				tagName="a"
				identifier="content"
				value={ attributes.content || '' }
				onChange={ ( value ) => setAttributes( { content: value } ) }
				placeholder={ __( 'Button text…', 'wee-builder' ) }
				aria-label={ __( 'Button text', 'wee-builder' ) }
				allowedFormats={ [] }
				withoutInteractiveFormatting
				disableLineBreaks
			/>
		</>
	);
}
