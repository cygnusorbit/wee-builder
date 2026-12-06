/**
 * Editor UI for the container.
 *
 * Inner blocks sit directly inside the wrapper (useInnerBlocksProps), so the
 * wrapper's flex layout applies to its children in the canvas. Per-device
 * styles are previewed through EditorStyle (src/editor/style/EditorStyle.js).
 */
import { __ } from '@wordpress/i18n';
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import { SelectControl } from '@wordpress/components';
import { WeeInspector } from '../../editor/inspector/WeeInspector';
import { useDevice } from '../../editor/state/useDevice';
import { useStyleValue } from '../../editor/state/useStyleValue';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
} from '../../editor/style/EditorStyle';
import { TAGS, WIDTHS, safeTag, safeWidth, containerClassName } from './shared';

const STYLE_GROUPS = [ 'spacing', 'background', 'border', 'size', 'flex' ];

// Editor-only mirror of assets/frontend.css (that file is not loaded in the editor).
const BASE = 'display:flex;flex-direction:column;box-sizing:border-box;width:100%';
const BOXED =
	';max-width:var(--wp--style--global--content-size,1140px);margin-left:auto;margin-right:auto';

export default function Edit( { attributes, setAttributes, clientId } ) {
	const Tag = safeTag( attributes.tag );
	const width = safeWidth( attributes.contentWidth );
	const device = useDevice();
	const style = useStyleValue( attributes, setAttributes );
	const editClass = useEditorStyleClass( clientId );

	const direction = style.inherited( 'flexDirection' );
	const orientation =
		typeof direction === 'string' && direction.indexOf( 'row' ) === 0
			? 'horizontal'
			: 'vertical';

	const blockProps = useBlockProps( {
		className: [
			containerClassName( width ),
			editClass,
			hiddenClassName( attributes, device ),
		]
			.filter( Boolean )
			.join( ' ' ),
	} );
	const innerProps = useInnerBlocksProps( blockProps, { orientation } );

	const content = (
		<>
			<SelectControl
				label={ __( 'HTML tag', 'wee-builder' ) }
				value={ Tag }
				options={ TAGS.map( ( value ) => ( {
					value,
					label: value,
				} ) ) }
				onChange={ ( value ) => setAttributes( { tag: safeTag( value ) } ) }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			<SelectControl
				label={ __( 'Content width', 'wee-builder' ) }
				value={ width }
				options={ WIDTHS.map( ( value ) => ( {
					value,
					label:
						value === 'boxed'
							? __( 'Boxed', 'wee-builder' )
							: __( 'Full width', 'wee-builder' ),
				} ) ) }
				onChange={ ( value ) =>
					setAttributes( { contentWidth: safeWidth( value ) } )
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
			<Tag { ...innerProps }>
				<EditorStyle
					clientId={ clientId }
					attributes={ attributes }
					base={ width === 'boxed' ? BASE + BOXED : BASE }
				/>
				{ innerProps.children }
			</Tag>
		</>
	);
}
