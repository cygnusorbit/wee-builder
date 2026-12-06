/**
 * Column layouts, offered as variations of wee/container (not a second block).
 *
 * Ruling: only the properties the style compiler whitelists are used, and only
 * values it accepts. The parent is a flex row (a column on mobile) with a 20px
 * gap. Each child column gets an explicit percentage `width` (50% or 33.333%),
 * 100% on mobile so stacked columns fill the row. There is no flex-grow in the
 * whitelist; flex items shrink by default, so the gap is absorbed evenly and
 * the columns stay equal. Children are contentWidth 'full' so the boxed
 * max-width and auto margins never apply to a column.
 */
import { __ } from '@wordpress/i18n';

const GAP = '20px';

function column( width ) {
	return [
		'wee/container',
		{
			contentWidth: 'full',
			weeStyle: {
				desktop: { width },
				mobile: { width: '100%' },
			},
		},
	];
}

function columns( name, title, description, width, count ) {
	return {
		name,
		title,
		description,
		icon: 'columns',
		isDefault: false,
		scope: [ 'block', 'inserter' ],
		attributes: {
			weeStyle: {
				desktop: { display: 'flex', flexDirection: 'row', gap: GAP },
				mobile: { flexDirection: 'column' },
			},
		},
		innerBlocks: Array.from( { length: count }, () => column( width ) ),
	};
}

const variations = [
	columns(
		'columns-2',
		__( '2 columns', 'wee-builder' ),
		__( 'Two equal columns that stack on mobile.', 'wee-builder' ),
		'50%',
		2
	),
	columns(
		'columns-3',
		__( '3 columns', 'wee-builder' ),
		__( 'Three equal columns that stack on mobile.', 'wee-builder' ),
		'33.333%',
		3
	),
];

export default variations;
