import { placementFor, presetIndex } from './placement';
import { normalizeConfig } from '../support/config';
import { rawConfig, sampleTree } from '../test-utils/editor-config';

const { elementMap } = normalizeConfig( rawConfig() );

/** sampleTree plus a second, empty container n_00000c06 (no columns). */
function treeWithEmptyContainer() {
	const tree = sampleTree();
	tree.root.push( { id: 'n_00000c06', type: 'container', content: {}, style: {}, advanced: { hideOn: [], cssId: '', cssClass: '' }, children: [] } );
	return tree;
}

describe( 'click-to-add placement', () => {
	it( 'selected column: the end of that column', () => {
		expect( placementFor( sampleTree(), 'n_00000c02', elementMap, 'button' ) ).toEqual( { parentId: 'n_00000c02', index: 2, node: 'button' } );
		expect( placementFor( sampleTree(), 'n_00000c05', elementMap, 'heading' ) ).toEqual( { parentId: 'n_00000c05', index: 0, node: 'heading' } );
	} );

	it( 'selected container: the end of its LAST column (P2b bug #2)', () => {
		expect( placementFor( sampleTree(), 'n_00000c01', elementMap, 'heading' ) ).toEqual( { parentId: 'n_00000c05', index: 0, node: 'heading' } );
	} );

	it( 'selected container without columns: a new 1/1 column holding the element', () => {
		const p = placementFor( treeWithEmptyContainer(), 'n_00000c06', elementMap, 'heading' );
		expect( p.parentId ).toBe( 'n_00000c06' );
		expect( p.index ).toBe( 0 );
		expect( p.node.type ).toBe( 'column' );
		expect( p.node.content.width ).toBe( '1_1' );
		expect( p.node.children ).toHaveLength( 1 );
		expect( p.node.children[ 0 ] ).toMatchObject( { type: 'heading', content: { text: 'Heading', level: '2' } } );
	} );

	it( 'selected element: right after it in its parent', () => {
		expect( placementFor( sampleTree(), 'n_00000c03', elementMap, 'image' ) ).toEqual( { parentId: 'n_00000c02', index: 1, node: 'image' } );
		expect( placementFor( sampleTree(), 'n_00000c04', elementMap, 'image' ) ).toEqual( { parentId: 'n_00000c02', index: 2, node: 'image' } );
	} );

	it( 'a column goes into the selected container, or after the column of the selection', () => {
		expect( placementFor( sampleTree(), 'n_00000c01', elementMap, 'column' ) ).toEqual( { parentId: 'n_00000c01', index: 2, node: 'column' } );
		expect( placementFor( sampleTree(), 'n_00000c02', elementMap, 'column' ) ).toEqual( { parentId: 'n_00000c01', index: 1, node: 'column' } );
		expect( placementFor( sampleTree(), 'n_00000c03', elementMap, 'column' ) ).toEqual( { parentId: 'n_00000c01', index: 1, node: 'column' } );
	} );

	it( 'containers: nested at the end of a selected column, after a selected element, after a selected container', () => {
		expect( placementFor( sampleTree(), 'n_00000c05', elementMap, 'container' ) ).toEqual( { parentId: 'n_00000c05', index: 0, node: 'container' } );
		expect( placementFor( sampleTree(), 'n_00000c03', elementMap, 'container' ) ).toEqual( { parentId: 'n_00000c02', index: 1, node: 'container' } );
		expect( placementFor( sampleTree(), 'n_00000c01', elementMap, 'container' ) ).toEqual( { parentId: null, index: 1, node: 'container' } );
	} );

	it( 'with nothing selected an element goes to the root in a container with a 1/1 column', () => {
		const p = placementFor( sampleTree(), null, elementMap, 'heading' );
		expect( p.parentId ).toBeNull();
		expect( p.index ).toBe( 1 );
		expect( p.node.type ).toBe( 'container' );
		expect( p.node.children[ 0 ].type ).toBe( 'column' );
		expect( p.node.children[ 0 ].content.width ).toBe( '1_1' );
		expect( p.node.children[ 0 ].children[ 0 ] ).toMatchObject( { type: 'heading', content: { text: 'Heading', level: '2' } } );
		const c = placementFor( sampleTree(), null, elementMap, 'column' );
		expect( c.node.children[ 0 ].children ).toEqual( [] );
		expect( placementFor( sampleTree(), null, elementMap, 'container' ) ).toEqual( { parentId: null, index: 1, node: 'container' } );
	} );

	it( 'an unknown selection behaves like no selection', () => {
		expect( placementFor( sampleTree(), 'n_deadbeef', elementMap, 'heading' ).node.type ).toBe( 'container' );
	} );

	it( 'unknown types cannot be placed', () => {
		expect( placementFor( sampleTree(), null, elementMap, 'nope' ) ).toBeNull();
		expect( placementFor( sampleTree(), null, elementMap, 'constructor' ) ).toBeNull();
	} );
} );

describe( 'layout preset index', () => {
	it( 'goes after the top-level container of the selection, or at the end', () => {
		const tree = treeWithEmptyContainer();
		expect( presetIndex( tree, 'n_00000c03' ) ).toBe( 1 );
		expect( presetIndex( tree, 'n_00000c01' ) ).toBe( 1 );
		expect( presetIndex( tree, 'n_00000c06' ) ).toBe( 2 );
		expect( presetIndex( tree, null ) ).toBe( 2 );
	} );
} );
