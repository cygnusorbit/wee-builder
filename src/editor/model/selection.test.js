import { topLevelIds, sameParent, siblingMove, parentId, firstChildId, breadcrumb } from './selection';
import { serializeNodes, parseClipboard, pasteTarget } from './clipboardTree';
import { normalizeConfig } from '../support/config';
import { rawConfig, sampleTree } from '../test-utils/editor-config';

const { elementMap } = normalizeConfig( rawConfig() );

describe( 'selection helpers', () => {
	it( 'topLevelIds keeps document order and drops nested and unknown ids', () => {
		expect( topLevelIds( sampleTree(), [ 'n_00000c04', 'n_00000c02', 'n_00000c05', 'n_x' ] ) ).toEqual( [ 'n_00000c02', 'n_00000c05' ] );
	} );

	it( 'sameParent', () => {
		expect( sameParent( sampleTree(), [ 'n_00000c03', 'n_00000c04' ] ) ).toBe( true );
		expect( sameParent( sampleTree(), [ 'n_00000c03', 'n_00000c05' ] ) ).toBe( false );
		expect( sameParent( sampleTree(), [ 'n_x' ] ) ).toBe( false );
	} );

	it( 'siblingMove (Alt+Up / Alt+Down) stays in the parent', () => {
		expect( siblingMove( sampleTree(), 'n_00000c04', -1 ) ).toEqual( { id: 'n_00000c04', parentId: 'n_00000c02', index: 0 } );
		expect( siblingMove( sampleTree(), 'n_00000c03', 1 ) ).toEqual( { id: 'n_00000c03', parentId: 'n_00000c02', index: 2 } );
		expect( siblingMove( sampleTree(), 'n_00000c03', -1 ) ).toBeNull();
		expect( siblingMove( sampleTree(), 'n_00000c04', 1 ) ).toBeNull();
		expect( siblingMove( sampleTree(), 'n_x', 1 ) ).toBeNull();
	} );

	it( 'parent, first child and breadcrumb', () => {
		expect( parentId( sampleTree(), 'n_00000c03' ) ).toBe( 'n_00000c02' );
		expect( parentId( sampleTree(), 'n_00000c01' ) ).toBeNull();
		expect( firstChildId( sampleTree(), 'n_00000c01' ) ).toBe( 'n_00000c02' );
		expect( firstChildId( sampleTree(), 'n_00000c05' ) ).toBeNull();
		expect( breadcrumb( sampleTree(), 'n_00000c03' ).map( ( b ) => b.type ) ).toEqual( [ 'container', 'column', 'heading' ] );
	} );
} );

describe( 'clipboard tree', () => {
	it( 'round-trips top-level nodes without ids', () => {
		const text = serializeNodes( sampleTree(), [ 'n_00000c03', 'n_00000c02' ] );
		const nodes = parseClipboard( text );
		expect( nodes ).toHaveLength( 1 );
		expect( nodes[ 0 ].type ).toBe( 'column' );
		expect( nodes[ 0 ].id ).toBeUndefined();
		expect( nodes[ 0 ].children[ 0 ].id ).toBeUndefined();
		expect( nodes[ 0 ].children[ 0 ].content ).toEqual( { text: 'Hello', level: '2' } );
		expect( serializeNodes( sampleTree(), [] ) ).toBeNull();
	} );

	it( 'ignores foreign or broken clipboard text', () => {
		expect( parseClipboard( 'hello' ) ).toBeNull();
		expect( parseClipboard( '{"weeBuilder":2,"nodes":[]}' ) ).toBeNull();
		expect( parseClipboard( '{"weeBuilder":1,"nodes":[1,"x"]}' ) ).toBeNull();
		expect( parseClipboard( '{weeBuilder' ) ).toBeNull();
		expect( parseClipboard( null ) ).toBeNull();
	} );

	it( 'pasteTarget: after the selection, into it, into a container\'s last column, or wrapped at the end', () => {
		const heading = parseClipboard( serializeNodes( sampleTree(), [ 'n_00000c03' ] ) );
		expect( pasteTarget( sampleTree(), 'n_00000c04', elementMap, heading ) ).toMatchObject( { parentId: 'n_00000c02', index: 2 } );
		expect( pasteTarget( sampleTree(), 'n_00000c05', elementMap, heading ) ).toMatchObject( { parentId: 'n_00000c05', index: 0 } );
		expect( pasteTarget( sampleTree(), 'n_00000c01', elementMap, heading ) ).toMatchObject( { parentId: 'n_00000c05', index: 0 } );
		const wrapped = pasteTarget( sampleTree(), null, elementMap, heading );
		expect( wrapped.parentId ).toBeNull();
		expect( wrapped.nodes[ 0 ].type ).toBe( 'container' );
		expect( wrapped.nodes[ 0 ].children[ 0 ].children[ 0 ].type ).toBe( 'heading' );
		const column = parseClipboard( serializeNodes( sampleTree(), [ 'n_00000c05' ] ) );
		expect( pasteTarget( sampleTree(), 'n_00000c03', elementMap, column ) ).toMatchObject( { parentId: 'n_00000c01', index: 1 } );
		expect( pasteTarget( sampleTree(), null, elementMap, column ) ).toMatchObject( { parentId: null, nodes: [ { type: 'container' } ] } );
		const container = parseClipboard( serializeNodes( sampleTree(), [ 'n_00000c01' ] ) );
		expect( pasteTarget( sampleTree(), 'n_00000c01', elementMap, container ) ).toMatchObject( { parentId: null, index: 1 } );
		expect( pasteTarget( sampleTree(), null, elementMap, [] ) ).toBeNull();
	} );
} );
