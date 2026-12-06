/**
 * Inspector shell: Content / Style / Advanced tabs in the block sidebar.
 *
 * Style values go through useStyleValue, so every control edits the device
 * currently selected in the editor preview; larger devices' values show as
 * placeholders.
 */
import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, TabPanel } from '@wordpress/components';
import { useStyleValue } from '../state/useStyleValue';
import { useDevice } from '../state/useDevice';
import SpacingControl from './controls/SpacingControl';
import TypographyControl from './controls/TypographyControl';
import ColorControl from './controls/ColorControl';
import BackgroundControl from './controls/BackgroundControl';
import BorderControl from './controls/BorderControl';
import SizeControl from './controls/SizeControl';
import FlexControl from './controls/FlexControl';
import AdvancedControl from './controls/AdvancedControl';

/** Style group slug to panel title and body, in display order of the caller. */
const GROUPS = {
	spacing: {
		title: () => __( 'Spacing', 'wee-builder' ),
		render: ( style, device ) => (
			<>
				<SpacingControl
					key={ 'padding-' + device }
					style={ style }
					prop="padding"
					label={ __( 'Padding', 'wee-builder' ) }
				/>
				<SpacingControl
					key={ 'margin-' + device }
					style={ style }
					prop="margin"
					label={ __( 'Margin', 'wee-builder' ) }
				/>
			</>
		),
	},
	typography: {
		title: () => __( 'Typography', 'wee-builder' ),
		render: ( style ) => <TypographyControl style={ style } />,
	},
	color: {
		title: () => __( 'Color', 'wee-builder' ),
		render: ( style ) => (
			<ColorControl
				style={ style }
				prop="color"
				label={ __( 'Text color', 'wee-builder' ) }
			/>
		),
	},
	background: {
		title: () => __( 'Background', 'wee-builder' ),
		render: ( style ) => <BackgroundControl style={ style } />,
	},
	border: {
		title: () => __( 'Border', 'wee-builder' ),
		render: ( style ) => <BorderControl style={ style } />,
	},
	size: {
		title: () => __( 'Size', 'wee-builder' ),
		render: ( style ) => <SizeControl style={ style } />,
	},
	flex: {
		title: () => __( 'Flex', 'wee-builder' ),
		render: ( style ) => <FlexControl style={ style } />,
	},
};

function deviceLabel( device ) {
	switch ( device ) {
		case 'tablet':
			return __( 'Tablet', 'wee-builder' );
		case 'mobile':
			return __( 'Mobile', 'wee-builder' );
		default:
			return __( 'Desktop', 'wee-builder' );
	}
}

export default function WeeInspector( {
	content = null,
	styleGroups = [],
	attributes,
	setAttributes,
} ) {
	const style = useStyleValue( attributes, setAttributes );
	const device = useDevice();

	const groups = [ ...new Set( Array.isArray( styleGroups ) ? styleGroups : [] ) ].filter(
		( name ) => Object.prototype.hasOwnProperty.call( GROUPS, name )
	);

	const tabs = [
		{ name: 'content', title: __( 'Content', 'wee-builder' ) },
		{ name: 'style', title: __( 'Style', 'wee-builder' ) },
		{ name: 'advanced', title: __( 'Advanced', 'wee-builder' ) },
	];

	const renderTab = ( tab ) => {
		if ( tab.name === 'content' ) {
			return <>{ content }</>;
		}
		if ( tab.name === 'advanced' ) {
			return (
				<AdvancedControl
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
			);
		}
		return (
			<>
				<p className="wee-inspector-device" data-device={ device }>
					{ __( 'Editing device:', 'wee-builder' ) }{ ' ' }
					<strong>{ deviceLabel( device ) }</strong>
				</p>
				{ groups.length === 0 && (
					<p>{ __( 'No style options for this element.', 'wee-builder' ) }</p>
				) }
				{ groups.map( ( name ) => (
					<PanelBody
						key={ name }
						title={ GROUPS[ name ].title() }
						initialOpen
					>
						{ GROUPS[ name ].render( style, device ) }
					</PanelBody>
				) ) }
			</>
		);
	};

	return (
		<InspectorControls>
			<TabPanel className="wee-inspector" tabs={ tabs }>
				{ renderTab }
			</TabPanel>
		</InspectorControls>
	);
}

export { WeeInspector };
