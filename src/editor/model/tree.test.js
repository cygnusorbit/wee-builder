import {
	coerceTree, locate, findNode, subtreeDepth, countNodes, collectIds, updateChildren,
	updateNode, removeNode, insertNode, cloneWithNewIds, makeNode, flatten,
} from './tree';
import { sequenceRng } from '../support/ids';
import { sampleTree } from '../test-utils/editor-config';

describe( 'tree helpers', () => {
	it( 'coerceTree fixes the outer shape and drops junk nodes', () => {
		expect( coerceTree( null ) ).toEqual( { version: 1, root: [] } );
		expect( coerceTree( { root: 'x' } ) ).toEqual( { version: 1, root: [] } );
		const t = coerceTree( { version: 9, root: [ { id: 'a', type: 'container', children: [ 5, { id: 'b', type: 'column' } ] }, { type: 'x' } ] } );
		expect( t.version ).toBe( 1 );
		expect( t.root ).toHaveLength( 1 );
		expect( t.root[ 0 ].children ).toEqual( [ { id: 'b', type: 'column', content: {}, style: {}, advanced: { hideOn: [], cssId: '', cssClass: '' } } ] );
	} );

	it( 'locate gives parent, index, depth and path', () => {
		const t = sampleTree();
		const loc = locate( t, 'n_00000c04' );
		expect( loc.parent.id ).toBe( 'n_00000c02' );
		expect( loc.index ).toBe( 1 );
		expect( loc.depth ).toBe( 3 );
		expect( loc.path.map( ( n ) => n.id ) ).toEqual( [ 'n_00000c01', 'n_00000c02', 'n_00000c04' ] );
		expect( locate( t, 'nope' ) ).toBeNull();
		expect( locate( t, null ) ).toBeNull();
		expect( findNode( t, 'n_00000c01' ).type ).toBe( 'container' );
	} );

	it( 'counts and depths', () => {
		const t = sampleTree();
		expect( countNodes( t.root ) ).toBe( 5 );
		expect( subtreeDepth( t.root[ 0 ] ) ).toBe( 3 );
		expect( [ ...collectIds( t ) ] ).toHaveLength( 5 );
		expect( flatten( t ).map( ( f ) => [ f.node.id, f.depth, f.parentId ] ) ).toEqual( [
			[ 'n_00000c01', 1, null ],
			[ 'n_00000c02', 2, 'n_00000c01' ],
			[ 'n_00000c03', 3, 'n_00000c02' ],
			[ 'n_00000c04', 3, 'n_00000c02' ],
			[ 'n_00000c05', 2, 'n_00000c01' ],
		] );
	} );

	it( 'updates are immutable and share untouched branches', () => {
		const t = sampleTree();
		const frozen = JSON.stringify( t );
		const t2 = updateNode( t, 'n_00000c03', ( n ) => ( { ...n, content: { text: 'x' } } ) );
		expect( JSON.stringify( t ) ).toBe( frozen );
		expect( findNode( t2, 'n_00000c03' ).content ).toEqual( { text: 'x' } );
		expect( t2.root[ 0 ].children[ 1 ] ).toBe( t.root[ 0 ].children[ 1 ] );
		expect( updateNode( t, 'nope', ( n ) => n ) ).toBe( t );
		expect( updateChildren( t, 'nope', ( l ) => l ) ).toBe( t );
		expect( removeNode( t, 'nope' ) ).toBe( t );
		expect( removeNode( t, 'n_00000c02' ).root[ 0 ].children.map( ( n ) => n.id ) ).toEqual( [ 'n_00000c05' ] );
		expect( insertNode( t, null, 0, { id: 'n', type: 'container', children: [] } ).root.map( ( n ) => n.id ) ).toEqual( [ 'n', 'n_00000c01' ] );
	} );

	it( 'cloneWithNewIds and makeNode', () => {
		const rng = sequenceRng( 0xa0 );
		const copy = cloneWithNewIds( sampleTree().root[ 0 ], rng );
		expect( flatten( { root: [ copy ] } ).map( ( f ) => f.node.id ) ).toEqual( [ 'n_000000a0', 'n_000000a1', 'n_000000a2', 'n_000000a3', 'n_000000a4' ] );
		const el = { type: 'heading', defaults: { text: 'H' }, allowedChildren: null };
		const n = makeNode( el, rng );
		expect( n ).toEqual( { id: 'n_000000a5', type: 'heading', content: { text: 'H' }, style: {}, advanced: { hideOn: [], cssId: '', cssClass: '' } } );
		n.content.text = 'changed';
		expect( el.defaults.text ).toBe( 'H' );
		expect( makeNode( { type: 'column', defaults: {}, allowedChildren: [ '*' ] }, rng ).children ).toEqual( [] );
	} );
} );
