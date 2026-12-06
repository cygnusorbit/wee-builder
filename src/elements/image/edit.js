/**
 * Editor UI for the image: a media placeholder until an image is chosen, then
 * the image. Alt text, replace and remove live in the Content tab.
 */
import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	MediaPlaceholder,
	MediaUpload,
} from '@wordpress/block-editor';
import { Button, TextControl } from '@wordpress/components';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { IMAGE_CLASS, EDITOR_BASE, imageSrc, imageAlt } from './shared';

const STYLE_GROUPS = [ 'size', 'spacing', 'border' ];
const ALLOWED_TYPES = [ 'image' ];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const device = useDevice();
	const editClass = useEditorStyleClass( clientId );
	const src = imageSrc( attributes.url );
	const alt = imageAlt( attributes.alt );

	const blockProps = useBlockProps( {
		className: [
			IMAGE_CLASS,
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );

	const onSelect = ( media ) => {
		if ( ! media || typeof media.url !== 'string' ) {
			return;
		}
		setAttributes( {
			id: Number.isInteger( media.id ) ? media.id : undefined,
			url: media.url,
			alt: alt || ( typeof media.alt === 'string' ? media.alt : '' ),
		} );
	};

	const content = (
		<>
			<TextControl
				label={ __( 'Alt text', 'wee-builder' ) }
				value={ alt }
				onChange={ ( value ) => setAttributes( { alt: value } ) }
				help={ __(
					'Describe the image for people who cannot see it. Leave empty for a decorative image.',
					'wee-builder'
				) }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			{ src && (
				<>
					<MediaUpload
						onSelect={ onSelect }
						allowedTypes={ ALLOWED_TYPES }
						value={ attributes.id }
						render={ ( { open } ) => (
							<Button variant="secondary" onClick={ open }>
								{ __( 'Replace image', 'wee-builder' ) }
							</Button>
						) }
					/>
					<Button
						variant="tertiary"
						isDestructive
						onClick={ () =>
							setAttributes( {
								id: undefined,
								url: undefined,
								alt: '',
							} )
						}
					>
						{ __( 'Remove image', 'wee-builder' ) }
					</Button>
				</>
			) }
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
				base={ EDITOR_BASE }
			/>
			{ src ? (
				<img { ...blockProps } src={ src } alt={ alt } />
			) : (
				<div { ...blockProps }>
					<MediaPlaceholder
						onSelect={ onSelect }
						allowedTypes={ ALLOWED_TYPES }
						accept="image/*"
						labels={ { title: __( 'Image', 'wee-builder' ) } }
					/>
				</div>
			) }
		</>
	);
}
