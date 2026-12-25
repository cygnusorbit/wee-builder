/**
 * Style tab groups: which style properties each group of Element::style_groups()
 * edits, and with which field. Keys are the Style\Compiler whitelist keys
 * (see compile.js); nothing outside that whitelist is offered. Containers
 * get no `gap` (their gaps are content.columnGap/rowGap, P1 ruling).
 */
import { __ } from '@wordpress/i18n';

const opts = ( list ) => list.map( ( v ) => ( { value: v, label: v || '—' } ) );

export function styleGroups() {
	return {
		spacing: {
			label: __( 'Spacing', 'wee-builder' ),
			fields: [
				{ key: 'margin', label: __( 'Margin', 'wee-builder' ), type: 'box' },
				{ key: 'padding', label: __( 'Padding', 'wee-builder' ), type: 'box' },
			],
		},
		typography: {
			label: __( 'Typography', 'wee-builder' ),
			fields: [
				{ key: 'fontFamily', label: __( 'Font family', 'wee-builder' ), type: 'font' },
				{ key: 'fontSize', label: __( 'Font size', 'wee-builder' ), type: 'dimension', min: 0, presets: 'sizes' },
				{ key: 'fontWeight', label: __( 'Font weight', 'wee-builder' ), type: 'select', options: opts( [ '', '300', '400', '500', '600', '700', '800' ] ) },
				{ key: 'lineHeight', label: __( 'Line height', 'wee-builder' ), type: 'dimension', units: [ '', 'px', 'em', 'rem' ], min: 0 },
				{ key: 'letterSpacing', label: __( 'Letter spacing', 'wee-builder' ), type: 'dimension', units: [ 'px', 'em', 'rem' ] },
				{ key: 'wordSpacing', label: __( 'Word spacing', 'wee-builder' ), type: 'dimension', units: [ 'px', 'em', 'rem' ] },
				{ key: 'columns', label: __( 'Columns', 'wee-builder' ), type: 'number', min: 1, max: 12 },
				{ key: 'direction', label: __( 'Direction', 'wee-builder' ), type: 'select', options: opts( [ '', 'ltr', 'rtl' ] ) },
				{ key: 'textTransform', label: __( 'Text transform', 'wee-builder' ), type: 'select', options: opts( [ '', 'none', 'uppercase', 'lowercase', 'capitalize' ] ) },
				{ key: 'fontStyle', label: __( 'Font style', 'wee-builder' ), type: 'select', options: opts( [ '', 'normal', 'italic' ] ) },
				{ key: 'fontStretch', label: __( 'Font width', 'wee-builder' ), type: 'select', options: opts( [ '', '75%', '87.5%', '100%', '112.5%', '125%', '150%' ] ) },
				{ key: 'textDecoration', label: __( 'Text decoration', 'wee-builder' ), type: 'select', options: opts( [ '', 'none', 'underline', 'line-through', 'overline' ] ) },
				{ key: 'whiteSpace', label: __( 'White space', 'wee-builder' ), type: 'select', options: opts( [ '', 'normal', 'nowrap', 'pre-wrap' ] ) },
				{ key: 'textWrap', label: __( 'Text wrap', 'wee-builder' ), type: 'select', options: opts( [ '', 'wrap', 'balance', 'pretty', 'nowrap' ] ) },
				{ key: 'overflowWrap', label: __( 'Overflow wrap', 'wee-builder' ), type: 'select', options: opts( [ '', 'normal', 'break-word', 'anywhere' ] ) },
				{ key: 'writingMode', label: __( 'Writing mode', 'wee-builder' ), type: 'select', options: opts( [ '', 'horizontal-tb', 'vertical-rl', 'vertical-lr' ] ) },
				{ key: 'listStyle', label: __( 'List style', 'wee-builder' ), type: 'text', help: __( 'For example none.', 'wee-builder' ) },
			],
		},
		color: {
			label: __( 'Color', 'wee-builder' ),
			fields: [ { key: 'color', label: __( 'Text color', 'wee-builder' ), type: 'color' } ],
		},
		background: {
			label: __( 'Background', 'wee-builder' ),
			fields: [
				{ key: 'backgroundColor', label: __( 'Background color', 'wee-builder' ), type: 'color' },
				{ key: 'backgroundImage', label: __( 'Gradient', 'wee-builder' ), type: 'text', help: __( 'For example linear-gradient(135deg, #7c5cff, #2d81ff).', 'wee-builder' ) },
				{ key: 'backgroundSize', label: __( 'Background size', 'wee-builder' ), type: 'select', options: opts( [ '', 'cover', 'contain', 'auto' ] ) },
				{ key: 'backgroundPosition', label: __( 'Background position', 'wee-builder' ), type: 'text', help: __( 'For example center, 50% 20%.', 'wee-builder' ) },
				{ key: 'backgroundRepeat', label: __( 'Background repeat', 'wee-builder' ), type: 'select', options: opts( [ '', 'no-repeat', 'repeat', 'repeat-x', 'repeat-y' ] ) },
				{ key: 'backgroundAttachment', label: __( 'Background attachment', 'wee-builder' ), type: 'select', options: opts( [ '', 'scroll', 'fixed' ] ) },
			],
		},
		border: {
			label: __( 'Border', 'wee-builder' ),
			fields: [
				{ key: 'borderStyle', label: __( 'Border style', 'wee-builder' ), type: 'select', options: opts( [ '', 'none', 'solid', 'dashed', 'dotted', 'double' ] ) },
				{ key: 'borderWidth', label: __( 'Border width', 'wee-builder' ), type: 'sides', units: [ 'px', 'em', 'rem' ], min: 0 },
				{ key: 'borderColor', label: __( 'Border color', 'wee-builder' ), type: 'color' },
				{ key: 'borderRadius', label: __( 'Border radius', 'wee-builder' ), type: 'sides', corners: true, units: [ 'px', '%', 'em', 'rem' ], min: 0 },
				{ key: 'borderTopLeftRadius', label: __( 'Radius top left', 'wee-builder' ), type: 'text' },
				{ key: 'borderTopRightRadius', label: __( 'Radius top right', 'wee-builder' ), type: 'text' },
				{ key: 'borderBottomRightRadius', label: __( 'Radius bottom right', 'wee-builder' ), type: 'text' },
				{ key: 'borderBottomLeftRadius', label: __( 'Radius bottom left', 'wee-builder' ), type: 'text' },
				{ key: 'borderTop', label: __( 'Border top', 'wee-builder' ), type: 'text', help: __( 'For example 1px solid #333.', 'wee-builder' ) },
				{ key: 'borderRight', label: __( 'Border right', 'wee-builder' ), type: 'text' },
				{ key: 'borderBottom', label: __( 'Border bottom', 'wee-builder' ), type: 'text' },
				{ key: 'borderLeft', label: __( 'Border left', 'wee-builder' ), type: 'text' },
				{ key: 'outline', label: __( 'Outline', 'wee-builder' ), type: 'text', help: __( 'For example 2px solid #2d81ff.', 'wee-builder' ) },
				{ key: 'outlineOffset', label: __( 'Outline offset', 'wee-builder' ), type: 'text' },
			],
		},
		size: {
			label: __( 'Size', 'wee-builder' ),
			fields: [
				{ key: 'width', label: __( 'Width', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'maxWidth', label: __( 'Max width', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'minHeight', label: __( 'Min height', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'height', label: __( 'Height', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'minWidth', label: __( 'Min width', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'maxHeight', label: __( 'Max height', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'aspectRatio', label: __( 'Aspect ratio', 'wee-builder' ), type: 'text', help: __( 'For example 16 / 9.', 'wee-builder' ) },
				{ key: 'overflow', label: __( 'Overflow', 'wee-builder' ), type: 'select', options: opts( [ '', 'visible', 'hidden', 'auto', 'clip' ] ) },
				{ key: 'objectFit', label: __( 'Image fit', 'wee-builder' ), type: 'select', options: opts( [ '', 'cover', 'contain', 'fill', 'none', 'scale-down' ] ) },
				{ key: 'objectPosition', label: __( 'Image position', 'wee-builder' ), type: 'text' },
			],
		},
		flex: {
			label: __( 'Layout', 'wee-builder' ),
			fields: [
				{ key: 'flexDirection', label: __( 'Direction', 'wee-builder' ), type: 'select', options: opts( [ '', 'row', 'row-reverse', 'column', 'column-reverse' ] ) },
				{ key: 'flexWrap', label: __( 'Wrap', 'wee-builder' ), type: 'select', options: opts( [ '', 'wrap', 'nowrap' ] ) },
				{ key: 'justifyContent', label: __( 'Justify content', 'wee-builder' ), type: 'select', options: opts( [ '', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly' ] ) },
				{ key: 'alignItems', label: __( 'Align items', 'wee-builder' ), type: 'select', options: opts( [ '', 'stretch', 'flex-start', 'center', 'flex-end', 'baseline' ] ) },
			],
		},
		position: {
			label: __( 'Position', 'wee-builder' ),
			fields: [
				{ key: 'position', label: __( 'Position', 'wee-builder' ), type: 'select', options: opts( [ '', 'static', 'relative', 'absolute', 'fixed', 'sticky' ] ) },
				{ key: 'top', label: __( 'Top', 'wee-builder' ), type: 'text', help: __( 'For example 0, 20px, 50%.', 'wee-builder' ) },
				{ key: 'right', label: __( 'Right', 'wee-builder' ), type: 'text' },
				{ key: 'bottom', label: __( 'Bottom', 'wee-builder' ), type: 'text' },
				{ key: 'left', label: __( 'Left', 'wee-builder' ), type: 'text' },
				{ key: 'zIndex', label: __( 'Z-index', 'wee-builder' ), type: 'text' },
				{ key: 'anchorOffset', label: __( 'Anchor offset', 'wee-builder' ), type: 'text', help: __( 'Space kept above this element when a link scrolls to it, for example 80px under a sticky header.', 'wee-builder' ) },
			],
		},
		transform: {
			label: __( 'Transform', 'wee-builder' ),
			fields: [
				{ key: 'transform', label: __( 'Transform', 'wee-builder' ), type: 'text', help: __( 'For example rotate(-3deg) translateY(4px) scale(1.05).', 'wee-builder' ) },
				{ key: 'transformOrigin', label: __( 'Transform origin', 'wee-builder' ), type: 'text' },
				{ key: 'perspective', label: __( 'Perspective', 'wee-builder' ), type: 'text' },
				{ key: 'perspectiveOrigin', label: __( 'Perspective origin', 'wee-builder' ), type: 'text' },
				{ key: 'transition', label: __( 'Transition', 'wee-builder' ), type: 'text', help: __( 'For example transform 0.3s ease.', 'wee-builder' ) },
				{ key: 'cursor', label: __( 'Cursor', 'wee-builder' ), type: 'select', options: opts( [ '', 'default', 'pointer', 'grab', 'crosshair', 'not-allowed', 'text' ] ) },
				{ key: 'pointerEvents', label: __( 'Pointer events', 'wee-builder' ), type: 'select', options: opts( [ '', 'auto', 'none' ] ) },
			],
		},
		effects: {
			label: __( 'Effects', 'wee-builder' ),
			fields: [
				{ key: 'opacity', label: __( 'Opacity', 'wee-builder' ), type: 'text', help: __( '0 to 1.', 'wee-builder' ) },
				{ key: 'filter', label: __( 'Filter', 'wee-builder' ), type: 'text', help: __( 'For example blur(4px) saturate(1.2).', 'wee-builder' ) },
				{ key: 'backdropFilter', label: __( 'Backdrop blur', 'wee-builder' ), type: 'text', help: __( 'For example blur(12px).', 'wee-builder' ) },
				{ key: 'mixBlendMode', label: __( 'Blend mode', 'wee-builder' ), type: 'select', options: opts( [ '', 'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'difference', 'exclusion' ] ) },
				{ key: 'clipPath', label: __( 'Clip path', 'wee-builder' ), type: 'text', help: __( 'For example polygon(0 0, 100% 0, 100% 90%, 0 100%).', 'wee-builder' ) },
				{ key: 'weeHover', label: __( 'Hover progress', 'wee-builder' ), type: 'text', help: __( 'A number from 0 to 1 that child rules can read, for example scaleX(var(--wee-hover,0)). Set it in the Hover state.', 'wee-builder' ) },
			],
		},
		shadow: {
			label: __( 'Shadow', 'wee-builder' ),
			fields: [
				{ key: 'boxShadow', label: __( 'Box shadow', 'wee-builder' ), type: 'text', help: __( 'For example 4px 4px 0 #101014 (hard) or 0 12px 30px rgba(0,0,0,.25) (soft).', 'wee-builder' ) },
				{ key: 'textShadow', label: __( 'Text shadow', 'wee-builder' ), type: 'text' },
			],
		},
		textfx: {
			label: __( 'Text effects', 'wee-builder' ),
			fields: [
				{ key: 'backgroundClip', label: __( 'Background clip', 'wee-builder' ), type: 'select', options: opts( [ '', 'border-box', 'padding-box', 'content-box', 'text' ] ) },
				{ key: 'webkitTextFillColor', label: __( 'Text fill color', 'wee-builder' ), type: 'color' },
				{ key: 'webkitTextStroke', label: __( 'Text stroke', 'wee-builder' ), type: 'stroke', help: __( 'For example 1px #ffffff. Gradient text: set a Gradient, Background clip = text, Text fill color = transparent.', 'wee-builder' ) },
			],
		},
		grid: {
			label: __( 'Grid and flex', 'wee-builder' ),
			fields: [
				{ key: 'display', label: __( 'Display', 'wee-builder' ), type: 'select', options: opts( [ '', 'block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'inline-block', 'contents', 'none' ] ) },
				{ key: 'gridTemplateColumns', label: __( 'Grid columns', 'wee-builder' ), type: 'text', help: __( 'For example repeat(4, 1fr) or 2fr 1fr.', 'wee-builder' ) },
				{ key: 'gridTemplateRows', label: __( 'Grid rows', 'wee-builder' ), type: 'text' },
				{ key: 'gridAutoRows', label: __( 'Grid auto rows', 'wee-builder' ), type: 'text' },
				{ key: 'gridAutoFlow', label: __( 'Grid auto flow', 'wee-builder' ), type: 'select', options: opts( [ '', 'row', 'column', 'dense', 'row dense', 'column dense' ] ) },
				{ key: 'rowGap', label: __( 'Row gap', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'columnGap', label: __( 'Column gap', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'placeItems', label: __( 'Place items', 'wee-builder' ), type: 'text', help: __( 'For example center.', 'wee-builder' ) },
				{ key: 'alignContent', label: __( 'Align content', 'wee-builder' ), type: 'select', options: opts( [ '', 'start', 'center', 'end', 'space-between', 'space-around', 'stretch' ] ) },
				{ key: 'justifyItems', label: __( 'Justify items', 'wee-builder' ), type: 'select', options: opts( [ '', 'start', 'center', 'end', 'stretch' ] ) },
				{ key: 'alignSelf', label: __( 'Align self', 'wee-builder' ), type: 'select', options: opts( [ '', 'auto', 'start', 'center', 'end', 'stretch' ] ) },
				{ key: 'justifySelf', label: __( 'Justify self', 'wee-builder' ), type: 'select', options: opts( [ '', 'auto', 'start', 'center', 'end', 'stretch' ] ) },
				{ key: 'gridColumn', label: __( 'Grid column', 'wee-builder' ), type: 'text', help: __( 'For example span 2.', 'wee-builder' ) },
				{ key: 'gridRow', label: __( 'Grid row', 'wee-builder' ), type: 'text' },
				{ key: 'flexGrow', label: __( 'Flex grow', 'wee-builder' ), type: 'text' },
				{ key: 'flexShrink', label: __( 'Flex shrink', 'wee-builder' ), type: 'text' },
				{ key: 'flexBasis', label: __( 'Flex basis', 'wee-builder' ), type: 'text' },
				{ key: 'order', label: __( 'Order', 'wee-builder' ), type: 'text' },
			],
		},
		navmenu: {
			label: __( 'Menu layout', 'wee-builder' ),
			fields: [
				{ key: 'weeNavGap', label: __( 'Gap between links', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'weeNavPad', label: __( 'Link padding', 'wee-builder' ), type: 'text', help: __( 'Plain menus: the padding of each link, for example 0 or 6px 0. Bar menus: left and right padding, for example 10px.', 'wee-builder' ) },
				{ key: 'weeNavLabelPad', label: __( 'Label padding', 'wee-builder' ), type: 'text', help: __( 'Bar menus. For example 2px 6px.', 'wee-builder' ) },
				{ key: 'weeNavJustify', label: __( 'Menu alignment', 'wee-builder' ), type: 'select', options: opts( [ '', 'flex-start', 'center', 'flex-end', 'space-between' ] ) },
				{ key: 'weeNavCaret', label: __( 'Arrow color', 'wee-builder' ), type: 'color' },
				{ key: 'weeNavCaretGap', label: __( 'Arrow spacing', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'weeNavHover', label: __( 'Link hover color', 'wee-builder' ), type: 'color', help: __( 'Colour of a link while the pointer is over it, in the bar and in the drop-down.', 'wee-builder' ) },
				{ key: 'weeNavActive', label: __( 'Active link color', 'wee-builder' ), type: 'color', help: __( 'Underline menus: colour of the current and hovered link and its line.', 'wee-builder' ) },
				{ key: 'weeNavSubPad', label: __( 'Drop-down link padding', 'wee-builder' ), type: 'text', help: __( 'Underline menus. For example 14px 10px.', 'wee-builder' ) },
				{ key: 'weeNavSubColor', label: __( 'Drop-down link color', 'wee-builder' ), type: 'color', help: __( 'Text colour inside the white drop-down panel.', 'wee-builder' ) },
			],
		},
		icon: {
			label: __( 'Icon', 'wee-builder' ),
			fields: [ { key: 'weeIconTone', label: __( 'Duotone tint', 'wee-builder' ), type: 'color', help: __( 'Fill behind the outline when the icon style is Duotone. Empty uses the icon colour.', 'wee-builder' ) } ],
		},
		counter: {
			label: __( 'Counter', 'wee-builder' ),
			fields: [ { key: 'weeCounterWeight', label: __( 'Number weight', 'wee-builder' ), type: 'select', options: opts( [ '', '300', '400', '500', '600', '700', '800', '900' ] ) } ],
		},
		align: {
			label: __( 'Alignment', 'wee-builder' ),
			fields: [ { key: 'textAlign', label: __( 'Text align', 'wee-builder' ), type: 'select', options: opts( [ '', 'left', 'center', 'right', 'justify' ] ) } ],
		},
	};
}

export const STYLE_GROUP_KEYS = Object.freeze( [ 'spacing', 'typography', 'color', 'background', 'border', 'size', 'flex', 'align', 'position', 'transform', 'effects', 'shadow', 'textfx', 'grid', 'navmenu', 'counter', 'icon' ] );

/**
 * The value a device inherits: tablet falls back to desktop, mobile to
 * tablet then desktop (max-width cascade).
 *
 * @param {Object} style  Node style.
 * @param {string} device Device.
 * @param {string} key    Property key.
 * @return {*} Inherited value or undefined.
 */
export function inheritedValue( style, device, key ) {
	const order = { desktop: [], tablet: [ 'desktop' ], mobile: [ 'tablet', 'desktop' ] }[ device ] || [];
	for ( const d of order ) {
		const v = style && style[ d ] && style[ d ][ key ];
		if ( v !== undefined && v !== '' ) {
			return v;
		}
	}
	return undefined;
}
