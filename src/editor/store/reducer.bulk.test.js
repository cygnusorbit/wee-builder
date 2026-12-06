/**
 * Reducer (P3): multi-select, remove/duplicate/move/insert many, content
 * and advanced patches for several nodes, the "+" insert target.
 */
import { createReducer } from './reducer';
import { initialState } from './initialState';
import * as A from './actions';
import { normalizeConfig } from '../support/config';
import { sequenceRng } from '../support/ids';
import { findNode, locate, collectIds } from '../model/tree';
import { rawConfig, sampleTree } from '../test-utils/editor-config';

const config = normalizeConfig( rawConfig() );
const rng = sequenceRng( 0x900 );
const run = ( state, ...actions ) => {
	const reducer = createReducer( { elementMap: config.elementMap, rng } );
	return actions.reduce( ( s, a, i ) => reducer( s, { at: i * 1000, ...a } ), state );
};
const loaded = () => run( initialState(), A.loadTree( sampleTree() ) );
const childIds = ( s, id ) => locate( s.tree, id ).node.children.map( ( c ) => c.id );

describe( 'multi-select', () => {
	it( 'select(id) replaces; toggle adds and removes; the primary is the last added', () => {
		let s = run( loaded(), A.select( 'n_00000c03' ) );
		expect( s.selectedIds ).toEqual( [ 'n_00000c03' ] );
		s = run( s, A.select( 'n_00000c04', 'toggle' ) );
		expect( s.selectedIds ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
		expect( s.selectedId ).toBe( 'n_00000c04' );
		s = run( s, A.select( 'n_00000c04', 'toggle' ) );
		expect( s.selectedIds ).toEqual( [ 'n_00000c03' ] );
		expect( s.selectedId ).toBe( 'n_00000c03' );
		s = run( s, A.select( 'n_00000c03', 'toggle' ) );
		expect( s.selectedIds ).toEqual( [] );
		expect( s.selectedId ).toBeNull();
		expect( s.panelTab ).toBe( 'elements' );
	} );

	it( 'a plain select of the primary collapses a multi-selection', () => {
		const s = run( loaded(), A.select( 'n_00000c03' ), A.select( 'n_00000c04', 'toggle' ), A.select( 'n_00000c04' ) );
		expect( s.selectedIds ).toEqual( [ 'n_00000c04' ] );
	} );

	it( 'removed nodes leave the selection; an insert selects only the new node', () => {
		let s = run( loaded(), A.select( 'n_00000c03' ), A.select( 'n_00000c04', 'toggle' ), A.remove( 'n_00000c04' ) );
		expect( s.selectedIds ).toEqual( [ 'n_00000c03' ] );
		expect( s.selectedId ).toBe( 'n_00000c03' );
		s = run( s, A.insert( 'n_00000c05', 0, 'button' ) );
		expect( s.selectedIds ).toEqual( [ s.selectedId ] );
		expect( findNode( s.tree, s.selectedId ).type ).toBe( 'button' );
	} );
} );

describe( 'bulk tree actions', () => {
	it( 'removeMany removes every node in one undo step and skips nested ids', () => {
		const s = run( loaded(), A.removeMany( [ 'n_00000c03', 'n_00000c02', 'n_00000c05' ] ) );
		expect( childIds( s, 'n_00000c01' ) ).toEqual( [] );
		expect( s.history.past ).toHaveLength( 1 );
		expect( run( s, A.undo() ).tree ).toEqual( sampleTree() );
		const same = loaded();
		expect( run( same, A.removeMany( [ 'n_nothere' ] ) ) ).toBe( same );
	} );

	it( 'duplicateMany copies each node after itself and selects the copies', () => {
		const s = run( loaded(), A.duplicateMany( [ 'n_00000c03', 'n_00000c04' ] ) );
		const ids = childIds( s, 'n_00000c02' );
		expect( ids ).toHaveLength( 4 );
		expect( ids[ 0 ] ).toBe( 'n_00000c03' );
		expect( ids[ 2 ] ).toBe( 'n_00000c04' );
		expect( s.selectedIds ).toEqual( [ ids[ 1 ], ids[ 3 ] ] );
		expect( findNode( s.tree, ids[ 1 ] ).content ).toEqual( { text: 'Hello', level: '2' } );
		expect( s.history.past ).toHaveLength( 1 );
	} );

	it( 'moveMany moves same-parent siblings together (index before removal)', () => {
		const s = run( loaded(), A.moveMany( [ 'n_00000c04', 'n_00000c03' ], 'n_00000c05', 0 ) );
		expect( childIds( s, 'n_00000c05' ) ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
		expect( childIds( s, 'n_00000c02' ) ).toEqual( [] );
		const back = run( s, A.moveMany( [ 'n_00000c03', 'n_00000c04' ], 'n_00000c02', 0 ) );
		expect( back.tree ).toEqual( sampleTree() );
	} );

	it( 'moveMany refuses mixed parents, hierarchy violations, cycles and no-ops', () => {
		const s = loaded();
		expect( run( s, A.moveMany( [ 'n_00000c03', 'n_00000c05' ], null, 0 ) ) ).toBe( s );
		expect( run( s, A.moveMany( [ 'n_00000c03' ], null, 0 ) ) ).toBe( s );
		expect( run( s, A.moveMany( [ 'n_00000c02' ], 'n_00000c02', 0 ) ) ).toBe( s );
		expect( run( s, A.moveMany( [ 'n_00000c03', 'n_00000c04' ], 'n_00000c02', 2 ) ) ).toBe( s );
	} );

	it( 'insertMany gives fresh ids, keeps the order and selects all', () => {
		const nodes = [
			{ type: 'heading', content: { text: 'A' }, style: {}, advanced: {} },
			{ type: 'text', content: { html: 'B' }, style: {}, advanced: {} },
		];
		const s = run( loaded(), A.insertMany( 'n_00000c05', 0, nodes ) );
		const ids = childIds( s, 'n_00000c05' );
		expect( ids ).toHaveLength( 2 );
		expect( s.selectedIds ).toEqual( ids );
		expect( findNode( s.tree, ids[ 0 ] ).content.text ).toBe( 'A' );
		expect( collectIds( s.tree ).size ).toBe( 7 );
	} );

	it( 'insertMany refuses the whole batch when one node does not fit', () => {
		const s = loaded();
		const nodes = [ { type: 'heading', content: {} }, { type: 'column', content: {}, children: [] } ];
		expect( run( s, A.insertMany( 'n_00000c05', 0, nodes ) ) ).toBe( s );
	} );

	it( 'updateContentMany patches several columns in one undo step', () => {
		const s = run( loaded(), A.updateContentMany( [
			{ id: 'n_00000c02', patch: { width: '2_3' } },
			{ id: 'n_00000c05', patch: { width: '1_3' } },
		] ) );
		expect( findNode( s.tree, 'n_00000c02' ).content.width ).toBe( '2_3' );
		expect( findNode( s.tree, 'n_00000c05' ).content.width ).toBe( '1_3' );
		expect( s.history.past ).toHaveLength( 1 );
		expect( run( s, A.updateContentMany( [ { id: 'n_00000c02', patch: { width: '2_3' } } ] ) ) ).toBe( s );
	} );

	it( 'updateAdvancedMany toggles hideOn and sets classes for every node', () => {
		let s = run( loaded(), A.updateAdvancedMany( [ 'n_00000c03', 'n_00000c04' ], { hide: { device: 'mobile', on: true } } ) );
		expect( findNode( s.tree, 'n_00000c03' ).advanced.hideOn ).toEqual( [ 'mobile' ] );
		expect( findNode( s.tree, 'n_00000c04' ).advanced.hideOn ).toEqual( [ 'mobile' ] );
		s = run( s, A.updateAdvancedMany( [ 'n_00000c03', 'n_00000c04' ], { hide: { device: 'mobile', on: false }, cssClass: 'x' } ) );
		expect( findNode( s.tree, 'n_00000c04' ).advanced ).toMatchObject( { hideOn: [], cssClass: 'x' } );
		const same = loaded();
		expect( run( same, A.updateAdvancedMany( [ 'n_00000c03' ], { hide: { device: 'tv', on: true } } ) ) ).toBe( same );
	} );

	it( 'the insert target opens the Elements tab and is cleared by a selection or when its parent goes', () => {
		let s = run( loaded(), A.setInsertTarget( { parentId: 'n_00000c02', index: 1 } ) );
		expect( s.insertTarget ).toEqual( { parentId: 'n_00000c02', index: 1 } );
		expect( s.panelTab ).toBe( 'elements' );
		expect( run( s, A.select( 'n_00000c03' ) ).insertTarget ).toBeNull();
		s = run( s, A.remove( 'n_00000c02' ) );
		expect( s.insertTarget ).toBeNull();
		const same = loaded();
		expect( run( same, A.setInsertTarget( { parentId: 'n_missing', index: 0 } ) ) ).toBe( same );
	} );
} );
