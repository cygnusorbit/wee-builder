/**
 * Test config: the core elements as the PHP editor page describes them
 * (window.weeEditorConfig shape), for Jest only.
 */
const ADV = { hideOn: [], cssId: '', cssClass: '' };

const RAW = {
	postId: 42,
	title: 'Test page',
	status: 'publish',
	restRoot: 'http://localhost/wp-json/',
	nonce: 'abc',
	canvasUrl: '',
	exitUrl: 'http://localhost/wp-admin/edit.php?post_type=page',
	viewUrl: 'http://localhost/?page_id=42',
	breakpoints: { tablet: 1024, mobile: 767 },
	devices: [
		{ key: 'desktop', width: null, minWidth: 1024 },
		{ key: 'tablet', width: 768 },
		{ key: 'mobile', width: 375 },
	],
	tier: 'free',
	presets: [],
	elements: [
		{
			type: 'container', label: 'Container', category: 'layout', icon: 'container',
			allowedChildren: [ 'column' ], explicitParentOnly: false, childWrapper: 'column',
			defaults: { tag: 'div', contentWidth: 'boxed', columnGap: 20, rowGap: 20 },
			schema: [
				{ key: 'tag', label: 'HTML tag', type: 'select', options: [ { value: 'div', label: 'div' }, { value: 'section', label: 'section' } ], default: 'div' },
				{ key: 'contentWidth', label: 'Content width', type: 'select', options: { boxed: 'Boxed', full: 'Full width' }, default: 'boxed' },
				{ key: 'columnGap', label: 'Column gap', type: 'number', min: 0, max: 120, step: 1, unit: 'px', default: 20 },
				{ key: 'rowGap', label: 'Row gap', type: 'number', min: 0, max: 120, step: 1, unit: 'px', default: 20 },
			],
			styleGroups: [ 'spacing', 'size', 'flex', 'background', 'border' ],
		},
		{
			type: 'column', label: 'Column', category: 'layout', icon: 'column',
			allowedChildren: [ '*' ], explicitParentOnly: true, childWrapper: null,
			defaults: { width: '1_1', widthTablet: '', widthMobile: '', tag: 'div', verticalAlign: 'start', spacing: 0 },
			schema: [
				{ key: 'width', label: 'Width', type: 'select', options: { '1_1': '1/1', '1_2': '1/2', '1_3': '1/3' }, default: '1_1' },
				{ key: 'spacing', label: 'Space between elements', type: 'number', min: 0, max: 200, step: 1, unit: 'px', default: 0 },
			],
			styleGroups: [ 'spacing', 'background', 'border' ],
		},
		{
			type: 'heading', label: 'Heading', category: 'basic', icon: 'heading', allowedChildren: null,
			defaults: { text: 'Heading', level: '2' },
			schema: [
				{ key: 'text', label: 'Text', type: 'text', default: 'Heading' },
				{ key: 'level', label: 'Heading level', type: 'select', options: { 1: 'H1', 2: 'H2', 3: 'H3' }, default: '2' },
			],
			styleGroups: [ 'spacing', 'typography', 'color', 'align' ],
		},
		{
			type: 'text', label: 'Text', category: 'basic', icon: 'text', allowedChildren: null,
			defaults: { html: 'Text' },
			schema: [ { key: 'html', label: 'Text', type: 'richtext', default: 'Text' } ],
			styleGroups: [ 'spacing', 'typography', 'color', 'align' ],
		},
		{
			type: 'button', label: 'Button', category: 'basic', icon: 'button', allowedChildren: null,
			defaults: { text: 'Click', url: '', target: false, rel: '' },
			schema: [
				{ key: 'text', label: 'Text', type: 'text', default: 'Click' },
				{ key: 'url', label: 'Link', type: 'url', default: '' },
				{ key: 'target', label: 'Open in new tab', type: 'toggle', default: false },
			],
			styleGroups: [ 'spacing', 'typography', 'color', 'background', 'border', 'align' ],
		},
		{
			type: 'image', label: 'Image', category: 'media', icon: 'image', allowedChildren: null,
			defaults: { image: { id: 0, url: '', alt: '' }, size: 'large' },
			schema: [ { key: 'image', label: 'Image', type: 'image', default: { id: 0, url: '', alt: '' } } ],
			styleGroups: [ 'spacing', 'size', 'border', 'align' ],
		},
		{
			type: 'icon', label: 'Icon', category: 'media', icon: 'icon', allowedChildren: null,
			defaults: { slug: 'star', size: 32 },
			schema: [ { key: 'slug', label: 'Icon', type: 'icon', default: 'star' } ],
			styleGroups: [ 'spacing', 'color', 'align' ],
		},
		{
			type: 'spacer', label: 'Spacer', category: 'basic', icon: 'spacer', allowedChildren: null,
			defaults: {}, schema: [], styleGroups: [ 'size' ],
		},
		{
			type: 'divider', label: 'Divider', category: 'basic', icon: 'divider', allowedChildren: null,
			defaults: {}, schema: [], styleGroups: [ 'spacing', 'border', 'size' ],
		},
	],
};

export const rawConfig = () => JSON.parse( JSON.stringify( RAW ) );

/** A small page: container > column(1/2) > heading, text; column(1/2) empty. */
export function sampleTree() {
	return {
		version: 1,
		root: [
			{
				id: 'n_00000c01', type: 'container', content: { tag: 'div' }, style: {}, advanced: { ...ADV },
				children: [
					{
						id: 'n_00000c02', type: 'column', content: { width: '1_2' }, style: {}, advanced: { ...ADV },
						children: [
							{ id: 'n_00000c03', type: 'heading', content: { text: 'Hello', level: '2' }, style: {}, advanced: { ...ADV } },
							{ id: 'n_00000c04', type: 'text', content: { html: 'World' }, style: {}, advanced: { ...ADV } },
						],
					},
					{ id: 'n_00000c05', type: 'column', content: { width: '1_2' }, style: {}, advanced: { ...ADV }, children: [] },
				],
			},
		],
	};
}
