/**
 * The Style tab in Elementor's order: Layout, Spacing, Size, Position,
 * Typography, Background, Border, Effects. Each field reuses the key, label
 * and field type of styleGroups.js (the Style\Compiler whitelist); `choose`
 * swaps a select for Elementor's icon/segmented buttons. A field is offered
 * only when its source group is in the element's style_groups(), and a
 * section only when it has a field left. `more: true` fields sit behind the
 * section's "Show more" toggle.
 */
import { __ } from '@wordpress/i18n';
import { styleGroups } from './styleGroups';

const labelled = ( list ) => list.map( ( [ value, label ] ) => ( { value, label } ) );

/**
 * @param {string} group  styleGroups() key the field comes from.
 * @param {string} key    Style property key.
 * @param {Object} [over] Overrides (type, label, options, icons, more, extra).
 * @return {Object} Field definition.
 */
function pick( group, key, over = {} ) {
	const base = styleGroups()[ group ].fields.find( ( f ) => f.key === key );
	return { ...base, ...over, group };
}

// Elementor offers these sections on every element, so they are never hidden.
const UNIVERSAL_GROUPS = [ 'grid', 'spacing', 'size', 'position', 'background', 'border', 'effects', 'shadow', 'transform' ];

// Grid-container fields are offered only while the element is a grid.
const GRID_ONLY = { display: [ 'grid', 'inline-grid' ] };
// Offsets and layering only act on a positioned element.
const POSITIONED = { position: [ 'relative', 'absolute', 'fixed', 'sticky' ] };

export function elementorSections() {
	return [
		{
			key: 'layout',
			label: __( 'Layout', 'wee-builder' ),
			fields: [
				pick( 'grid', 'display', {
					type: 'choose',
					options: labelled( [ [ 'block', __( 'Block', 'wee-builder' ) ], [ 'flex', __( 'Flex', 'wee-builder' ) ], [ 'inline-block', __( 'In-line', 'wee-builder' ) ] ] ),
					extra: labelled( [ [ 'inline-flex', 'inline-flex' ], [ 'grid', 'grid' ], [ 'inline-grid', 'inline-grid' ], [ 'contents', 'contents' ], [ 'none', 'none' ] ] ),
				} ),
				pick( 'flex', 'flexDirection', {
					type: 'choose',
					options: labelled( [ [ 'row', __( 'Row', 'wee-builder' ) ], [ 'column', __( 'Column', 'wee-builder' ) ], [ 'row-reverse', __( 'Reversed row', 'wee-builder' ) ], [ 'column-reverse', __( 'Reversed column', 'wee-builder' ) ] ] ),
					icons: { row: 'arrow-right', column: 'arrow-down', 'row-reverse': 'arrow-left', 'column-reverse': 'arrow-up' },
				} ),
				pick( 'flex', 'justifyContent', {
					label: __( 'Justify content', 'wee-builder' ),
					type: 'choose',
					options: labelled( [ [ 'flex-start', __( 'Start', 'wee-builder' ) ], [ 'center', __( 'Center', 'wee-builder' ) ], [ 'flex-end', __( 'End', 'wee-builder' ) ], [ 'space-between', __( 'Space between', 'wee-builder' ) ], [ 'space-around', __( 'Space around', 'wee-builder' ) ], [ 'space-evenly', __( 'Space evenly', 'wee-builder' ) ] ] ),
					icons: { 'flex-start': 'justify-start', center: 'justify-center', 'flex-end': 'justify-end', 'space-between': 'justify-between', 'space-around': 'justify-around', 'space-evenly': 'justify-evenly' },
				} ),
				pick( 'flex', 'alignItems', {
					type: 'choose',
					options: labelled( [ [ 'flex-start', __( 'Start', 'wee-builder' ) ], [ 'center', __( 'Center', 'wee-builder' ) ], [ 'flex-end', __( 'End', 'wee-builder' ) ], [ 'stretch', __( 'Stretch', 'wee-builder' ) ] ] ),
					icons: { 'flex-start': 'align-start', center: 'align-center', 'flex-end': 'align-end', stretch: 'align-stretch' },
				} ),
				pick( 'grid', 'rowGap', { label: __( 'Row gap', 'wee-builder' ), half: true } ),
				pick( 'grid', 'columnGap', { half: true } ),
				pick( 'flex', 'flexWrap', {
					type: 'choose',
					options: labelled( [ [ 'nowrap', __( 'No wrap', 'wee-builder' ) ], [ 'wrap', __( 'Wrap', 'wee-builder' ) ] ] ),
					icons: { nowrap: 'nowrap', wrap: 'wrap' },
				} ),
				pick( 'grid', 'gridTemplateColumns', { when: GRID_ONLY } ),
				pick( 'grid', 'gridTemplateRows', { when: GRID_ONLY } ),
				pick( 'grid', 'gridAutoRows', { when: GRID_ONLY } ),
				pick( 'grid', 'gridAutoFlow', { when: GRID_ONLY } ),
				pick( 'grid', 'placeItems', { when: GRID_ONLY } ),
				pick( 'grid', 'alignContent', { more: true } ),
				pick( 'grid', 'justifyItems', { when: GRID_ONLY } ),
				pick( 'grid', 'alignSelf', {
					type: 'choose',
					more: true,
					options: labelled( [ [ 'start', __( 'Start', 'wee-builder' ) ], [ 'center', __( 'Center', 'wee-builder' ) ], [ 'end', __( 'End', 'wee-builder' ) ], [ 'stretch', __( 'Stretch', 'wee-builder' ) ] ] ),
					icons: { start: 'align-start', center: 'align-center', end: 'align-end', stretch: 'align-stretch' },
				} ),
				pick( 'grid', 'justifySelf', { more: true } ),
				pick( 'grid', 'gridColumn', { more: true } ),
				pick( 'grid', 'gridRow', { more: true } ),
				pick( 'grid', 'order', {
					type: 'choose',
					more: true,
					options: labelled( [ [ '-99999', __( 'First', 'wee-builder' ) ], [ '99999', __( 'Last', 'wee-builder' ) ] ] ),
					icons: { '-99999': 'order-start', 99999: 'order-end' },
				} ),
				pick( 'grid', 'flexGrow', { type: 'choose', more: true, label: __( 'Flex grow', 'wee-builder' ), options: labelled( [ [ '1', __( 'Grow', 'wee-builder' ) ], [ '0', __( 'None', 'wee-builder' ) ] ] ), icons: { 1: 'grow', 0: 'nowrap' } } ),
				pick( 'grid', 'flexShrink', { type: 'choose', more: true, label: __( 'Flex shrink', 'wee-builder' ), options: labelled( [ [ '1', __( 'Shrink', 'wee-builder' ) ], [ '0', __( 'None', 'wee-builder' ) ] ] ), icons: { 1: 'shrink', 0: 'nowrap' } } ),
				pick( 'grid', 'flexBasis', { more: true } ),
			],
		},
		{
			key: 'spacing',
			label: __( 'Spacing', 'wee-builder' ),
			fields: [ pick( 'spacing', 'margin' ), pick( 'spacing', 'padding' ) ],
		},
		{
			key: 'size',
			label: __( 'Size', 'wee-builder' ),
			fields: [
				pick( 'size', 'width', { half: true } ),
				pick( 'size', 'height', { half: true } ),
				pick( 'size', 'minWidth', { half: true } ),
				pick( 'size', 'minHeight', { half: true } ),
				pick( 'size', 'maxWidth', { half: true } ),
				pick( 'size', 'maxHeight', { half: true } ),
				pick( 'size', 'overflow', {
					type: 'choose',
					options: labelled( [ [ 'visible', __( 'Visible', 'wee-builder' ) ], [ 'hidden', __( 'Hidden', 'wee-builder' ) ], [ 'auto', __( 'Auto', 'wee-builder' ) ] ] ),
					icons: { visible: 'eye', hidden: 'eye-off', auto: 'overflow-auto' },
				} ),
				pick( 'size', 'aspectRatio', { type: 'select', more: true, help: undefined, options: labelled( [ [ '', '' ], [ 'auto', __( 'Auto', 'wee-builder' ) ], [ '1/1', '1/1' ], [ '4/3', '4/3' ], [ '3/4', '3/4' ], [ '16/9', '16/9' ], [ '9/16', '9/16' ], [ '3/2', '3/2' ], [ '2/3', '2/3' ] ] ) } ),
				pick( 'size', 'objectFit', { more: true, options: labelled( [ [ '', '' ], [ 'fill', __( 'Fill', 'wee-builder' ) ], [ 'cover', __( 'Cover', 'wee-builder' ) ], [ 'contain', __( 'Contain', 'wee-builder' ) ], [ 'none', __( 'None', 'wee-builder' ) ], [ 'scale-down', __( 'Scale down', 'wee-builder' ) ] ] ) } ),
				pick( 'size', 'objectPosition', { type: 'select', more: true, help: undefined, options: labelled( [ [ '', '' ], [ 'center', __( 'Center', 'wee-builder' ) ], [ 'top', __( 'Top', 'wee-builder' ) ], [ 'bottom', __( 'Bottom', 'wee-builder' ) ], [ 'left', __( 'Left', 'wee-builder' ) ], [ 'right', __( 'Right', 'wee-builder' ) ], [ 'top left', __( 'Top left', 'wee-builder' ) ], [ 'top right', __( 'Top right', 'wee-builder' ) ], [ 'bottom left', __( 'Bottom left', 'wee-builder' ) ], [ 'bottom right', __( 'Bottom right', 'wee-builder' ) ] ] ) } ),
			],
		},
		{
			key: 'position',
			label: __( 'Position', 'wee-builder' ),
			fields: [
				pick( 'position', 'position', { options: labelled( [ [ '', '' ], [ 'static', __( 'Static', 'wee-builder' ) ], [ 'relative', __( 'Relative', 'wee-builder' ) ], [ 'absolute', __( 'Absolute', 'wee-builder' ) ], [ 'fixed', __( 'Fixed', 'wee-builder' ) ], [ 'sticky', __( 'Sticky', 'wee-builder' ) ] ] ) } ),
				pick( 'position', 'top', { type: 'dimension', half: true, sideIcon: 'top', when: POSITIONED, help: undefined } ),
				pick( 'position', 'right', { type: 'dimension', half: true, sideIcon: 'right', when: POSITIONED } ),
				pick( 'position', 'bottom', { type: 'dimension', half: true, sideIcon: 'bottom', when: POSITIONED } ),
				pick( 'position', 'left', { type: 'dimension', half: true, sideIcon: 'left', when: POSITIONED } ),
				pick( 'position', 'zIndex', { lock: { when: POSITIONED, note: __( 'Z-index only works on positioned elements. Change position to relative, absolute, or fixed to enable layering.', 'wee-builder' ) } } ),
				pick( 'position', 'anchorOffset', { type: 'dimension', help: undefined, divider: true, units: [ 'px', 'em', 'rem', 'vw', 'vh' ] } ),
			],
		},
		{
			key: 'typography',
			label: __( 'Typography', 'wee-builder' ),
			fields: [
				pick( 'typography', 'fontFamily', { blank: true } ),
				pick( 'typography', 'fontWeight', { options: labelled( [ [ '', '' ], [ '100', '100 - Thin' ], [ '200', '200 - Extra light' ], [ '300', '300 - Light' ], [ '400', '400 - Normal' ], [ '500', '500 - Medium' ], [ '600', '600 - Semi bold' ], [ '700', '700 - Bold' ], [ '800', '800 - Extra bold' ], [ '900', '900 - Black' ] ] ) } ),
				pick( 'typography', 'fontSize', { presets: undefined } ),
				pick( 'align', 'textAlign', {
					type: 'choose',
					divider: true,
					label: __( 'Text align', 'wee-builder' ),
					options: labelled( [ [ 'left', __( 'Start', 'wee-builder' ) ], [ 'center', __( 'Center', 'wee-builder' ) ], [ 'right', __( 'End', 'wee-builder' ) ], [ 'justify', __( 'Justify', 'wee-builder' ) ] ] ),
					icons: { left: 'text-left', center: 'text-center', right: 'text-right', justify: 'text-justify' },
				} ),
				pick( 'color', 'color', { label: __( 'Text color', 'wee-builder' ) } ),
				pick( 'typography', 'lineHeight', { more: true } ),
				pick( 'typography', 'letterSpacing', { more: true } ),
				pick( 'typography', 'wordSpacing', { more: true } ),
				pick( 'typography', 'columns', { more: true, help: undefined } ),
				pick( 'typography', 'textDecoration', {
					more: true,
					divider: true,
					type: 'choose',
					label: __( 'Line decoration', 'wee-builder' ),
					options: labelled( [ [ 'none', __( 'None', 'wee-builder' ) ], [ 'underline', __( 'Underline', 'wee-builder' ) ], [ 'line-through', __( 'Line-through', 'wee-builder' ) ], [ 'overline', __( 'Overline', 'wee-builder' ) ] ] ),
					icons: { none: 'dash', underline: 'text-underline', 'line-through': 'text-strike', overline: 'text-overline' },
				} ),
				pick( 'typography', 'textTransform', {
					more: true,
					type: 'choose',
					options: labelled( [ [ 'none', __( 'None', 'wee-builder' ) ], [ 'capitalize', __( 'Capitalize', 'wee-builder' ) ], [ 'uppercase', __( 'Uppercase', 'wee-builder' ) ], [ 'lowercase', __( 'Lowercase', 'wee-builder' ) ] ] ),
					icons: { none: 'dash', capitalize: 'case-capitalize', uppercase: 'case-upper', lowercase: 'case-lower' },
				} ),
				pick( 'typography', 'direction', {
					more: true,
					type: 'choose',
					options: labelled( [ [ 'ltr', __( 'Left to right', 'wee-builder' ) ], [ 'rtl', __( 'Right to left', 'wee-builder' ) ] ] ),
					icons: { ltr: 'dir-ltr', rtl: 'dir-rtl' },
				} ),
				pick( 'typography', 'fontStyle', {
					more: true,
					type: 'choose',
					options: labelled( [ [ 'normal', __( 'Normal', 'wee-builder' ) ], [ 'italic', __( 'Italic', 'wee-builder' ) ] ] ),
					icons: { normal: 'dash', italic: 'italic' },
				} ),
				pick( 'typography', 'fontStretch', {
					more: true,
					options: labelled( [ [ '', '' ], [ '75%', __( 'Condensed (75%)', 'wee-builder' ) ], [ '87.5%', __( 'Semi condensed (87.5%)', 'wee-builder' ) ], [ '100%', __( 'Normal (100%)', 'wee-builder' ) ], [ '112.5%', __( 'Semi expanded (112.5%)', 'wee-builder' ) ], [ '125%', __( 'Expanded (125%)', 'wee-builder' ) ], [ '150%', __( 'Extra expanded (150%)', 'wee-builder' ) ] ] ),
				} ),
				pick( 'textfx', 'webkitTextStroke', { more: true, help: undefined } ),
			],
		},
		{
			key: 'background',
			label: __( 'Background', 'wee-builder' ),
			fields: [
				pick( 'background', 'backgroundImage', { type: 'overlay', settings: true, label: __( 'Overlay', 'wee-builder' ), help: undefined } ),
				pick( 'background', 'backgroundColor', { label: __( 'Color', 'wee-builder' ) } ),
				{
					...pick( 'textfx', 'backgroundClip', {
						label: __( 'Clipping', 'wee-builder' ),
						more: false,
						options: labelled( [ [ '', '' ], [ 'border-box', __( 'Full element', 'wee-builder' ) ], [ 'padding-box', __( 'Padding edges', 'wee-builder' ) ], [ 'content-box', __( 'Content edges', 'wee-builder' ) ], [ 'text', __( 'Text', 'wee-builder' ) ] ] ),
					} ),
					group: 'background',
				},
			],
		},
		{
			key: 'border',
			label: __( 'Border', 'wee-builder' ),
			fields: [
				pick( 'border', 'borderWidth' ),
				pick( 'border', 'borderColor' ),
				pick( 'border', 'borderStyle', {
					label: __( 'Border type', 'wee-builder' ),
					options: labelled( [ [ '', '' ], [ 'none', __( 'None', 'wee-builder' ) ], [ 'solid', __( 'Solid', 'wee-builder' ) ], [ 'dashed', __( 'Dashed', 'wee-builder' ) ], [ 'dotted', __( 'Dotted', 'wee-builder' ) ], [ 'double', __( 'Double', 'wee-builder' ) ], [ 'groove', __( 'Groove', 'wee-builder' ) ], [ 'ridge', __( 'Ridge', 'wee-builder' ) ], [ 'inset', __( 'Inset', 'wee-builder' ) ], [ 'outset', __( 'Outset', 'wee-builder' ) ] ] ),
				} ),
				pick( 'border', 'borderRadius' ),
			],
		},
		{
			key: 'effects',
			label: __( 'Effects', 'wee-builder' ),
			fields: [
				pick( 'effects', 'mixBlendMode', { label: __( 'Blend mode', 'wee-builder' ), options: labelled( [ [ '', '' ], [ 'normal', __( 'Normal', 'wee-builder' ) ], [ 'multiply', __( 'Multiply', 'wee-builder' ) ], [ 'screen', __( 'Screen', 'wee-builder' ) ], [ 'overlay', __( 'Overlay', 'wee-builder' ) ], [ 'darken', __( 'Darken', 'wee-builder' ) ], [ 'lighten', __( 'Lighten', 'wee-builder' ) ], [ 'color-dodge', __( 'Color dodge', 'wee-builder' ) ], [ 'color-burn', __( 'Color burn', 'wee-builder' ) ], [ 'saturation', __( 'Saturation', 'wee-builder' ) ], [ 'color', __( 'Color', 'wee-builder' ) ], [ 'difference', __( 'Difference', 'wee-builder' ) ], [ 'exclusion', __( 'Exclusion', 'wee-builder' ) ], [ 'hue', __( 'Hue', 'wee-builder' ) ], [ 'luminosity', __( 'Luminosity', 'wee-builder' ) ], [ 'soft-light', __( 'Soft light', 'wee-builder' ) ], [ 'hard-light', __( 'Hard light', 'wee-builder' ) ] ] ) } ),
				pick( 'effects', 'opacity', { type: 'percent', help: undefined } ),
				pick( 'shadow', 'boxShadow', { type: 'layers', kind: 'boxShadow' } ),
				pick( 'transform', 'transform', { type: 'layers', kind: 'transform', settings: true, help: undefined } ),
				pick( 'transform', 'transition', { type: 'layers', kind: 'transition', label: __( 'Transitions', 'wee-builder' ), help: undefined } ),
				pick( 'effects', 'filter', { type: 'layers', kind: 'filter', label: __( 'Filters', 'wee-builder' ), help: undefined } ),
				pick( 'effects', 'backdropFilter', { type: 'layers', kind: 'filter', label: __( 'Backdrop filters', 'wee-builder' ), help: undefined } ),
				pick( 'effects', 'weeHover' ),
			],
		},
		{
			key: 'navmenu',
			label: __( 'Menu layout', 'wee-builder' ),
			fields: [ 'weeNavGap', 'weeNavPad', 'weeNavLabelPad', 'weeNavJustify', 'weeNavCaret', 'weeNavCaretGap', 'weeNavHover', 'weeNavSubColor', 'weeNavActive', 'weeNavSubPad' ].map( ( k ) => pick( 'navmenu', k ) ),
		},
		{
			key: 'icon',
			label: __( 'Icon', 'wee-builder' ),
			fields: [ pick( 'icon', 'weeIconTone' ) ],
		},
		{
			key: 'counter',
			label: __( 'Counter', 'wee-builder' ),
			fields: [ pick( 'counter', 'weeCounterWeight' ) ],
		},
	];
}

/**
 * Sections with only the fields whose group the element offers.
 *
 * @param {string[]} elementGroups Element style_groups().
 * @return {Object[]} Sections { key, label, fields } with at least one field.
 */
export function sectionsFor( elementGroups ) {
	const allowed = [ ...new Set( [ ...UNIVERSAL_GROUPS, ...elementGroups ] ) ];
	return elementorSections()
		.map( ( s ) => ( { ...s, fields: s.fields.filter( ( f ) => allowed.includes( f.group ) ) } ) )
		.filter( ( s ) => s.fields.length );
}
