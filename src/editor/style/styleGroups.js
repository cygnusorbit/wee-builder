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
			],
		},
		color: {
			label: __( 'Color', 'wee-builder' ),
			fields: [ { key: 'color', label: __( 'Text color', 'wee-builder' ), type: 'color' } ],
		},
		background: {
			label: __( 'Background', 'wee-builder' ),
			fields: [ { key: 'backgroundColor', label: __( 'Background color', 'wee-builder' ), type: 'color' } ],
		},
		border: {
			label: __( 'Border', 'wee-builder' ),
			fields: [
				{ key: 'borderStyle', label: __( 'Border style', 'wee-builder' ), type: 'select', options: opts( [ '', 'none', 'solid', 'dashed', 'dotted', 'double' ] ) },
				{ key: 'borderWidth', label: __( 'Border width', 'wee-builder' ), type: 'dimension', units: [ 'px', 'em', 'rem' ], min: 0 },
				{ key: 'borderColor', label: __( 'Border color', 'wee-builder' ), type: 'color' },
				{ key: 'borderRadius', label: __( 'Border radius', 'wee-builder' ), type: 'dimension', units: [ 'px', '%', 'em', 'rem' ], min: 0 },
			],
		},
		size: {
			label: __( 'Size', 'wee-builder' ),
			fields: [
				{ key: 'width', label: __( 'Width', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'maxWidth', label: __( 'Max width', 'wee-builder' ), type: 'dimension', min: 0 },
				{ key: 'minHeight', label: __( 'Min height', 'wee-builder' ), type: 'dimension', min: 0 },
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
		align: {
			label: __( 'Alignment', 'wee-builder' ),
			fields: [ { key: 'textAlign', label: __( 'Text align', 'wee-builder' ), type: 'select', options: opts( [ '', 'left', 'center', 'right', 'justify' ] ) } ],
		},
	};
}

export const STYLE_GROUP_KEYS = Object.freeze( [ 'spacing', 'typography', 'color', 'background', 'border', 'size', 'flex', 'align' ] );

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
