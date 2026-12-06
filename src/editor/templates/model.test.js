/**
 * Template helpers: which container "Save as template" saves, id
 * stripping, the insert index (preset rule).
 */
import { sectionFor, stripIds, templateTree, templateNodes, insertIndex } from './model';
import { sampleTree } from '../test-utils/editor-config';

const nested = () => ( {
	version: 1,
	root: [
		{
			id: 'n_00000a01', type: 'container', content: {}, style: {}, advanced: {},
			children: [
				{
					id: 'n_00000a02', type: 'column', content: {}, style: {}, advanced: {},
					children: [
						{
							id: 'n_00000a03', type: 'container', content: { tag: 'section' }, style: {}, advanced: {},
							children: [ { id: 'n_00000a04', type: 'column', content: {}, style: {}, advanced: {}, children: [ { id: 'n_00000a05', type: 'heading', content: { text: 'Deep' }, style: {}, advanced: {} } ] } ],
						},
					],
				},
			],
		},
		{ id: 'n_00000b01', type: 'container', content: {}, style: {}, advanced: {}, children: [] },
	],
} );

describe( 'templates/model', () => {
	it( 'sectionFor: the container itself, else the nearest container ancestor', () => {
		const tree = nested();
		expect( sectionFor( tree, 'n_00000a01' ).id ).toBe( 'n_00000a01' );
		expect( sectionFor( tree, 'n_00000a02' ).id ).toBe( 'n_00000a01' );
		expect( sectionFor( tree, 'n_00000a05' ).id ).toBe( 'n_00000a03' );
		expect( sectionFor( tree, 'n_00000a04' ).id ).toBe( 'n_00000a03' );
		expect( sectionFor( tree, 'nope' ) ).toBeNull();
		expect( sectionFor( tree, null ) ).toBeNull();
	} );

	it( 'stripIds copies deeply without ids', () => {
		const tree = nested();
		const copy = stripIds( tree.root );
		expect( JSON.stringify( copy ) ).not.toContain( '"id"' );
		expect( copy[ 0 ].children[ 0 ].children[ 0 ].children[ 0 ].children[ 0 ].content.text ).toBe( 'Deep' );
		copy[ 0 ].content.tag = 'changed';
		expect( tree.root[ 0 ].content.tag ).toBeUndefined();
		expect( stripIds( null ) ).toEqual( [] );
		expect( stripIds( [ 'x', null, { type: 'heading', id: 'n_1' } ] ) ).toEqual( [ { type: 'heading' } ] );
	} );

	it( 'templateTree wraps one container; templateNodes reads a template', () => {
		const tree = nested();
		const t = templateTree( sectionFor( tree, 'n_00000a05' ) );
		expect( t.version ).toBe( 1 );
		expect( t.root ).toHaveLength( 1 );
		expect( t.root[ 0 ].type ).toBe( 'container' );
		expect( t.root[ 0 ].id ).toBeUndefined();
		expect( templateNodes( { tree: tree } ) ).toHaveLength( 2 );
		expect( templateNodes( { tree: null } ) ).toEqual( [] );
		expect( templateNodes( null ) ).toEqual( [] );
	} );

	it( 'insertIndex follows the layout preset rule', () => {
		const tree = nested();
		expect( insertIndex( tree, 'n_00000a05' ) ).toBe( 1 );
		expect( insertIndex( tree, 'n_00000b01' ) ).toBe( 2 );
		expect( insertIndex( tree, null ) ).toBe( 2 );
		expect( insertIndex( sampleTree(), 'n_00000c03' ) ).toBe( 1 );
	} );
} );
