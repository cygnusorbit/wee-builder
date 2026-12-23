/**
 * Reducer: navigation/UI actions, insert, presets, remove, duplicate, move.
 * (Content/style/advanced edits and history: reducer.edit.test.js.)
 */
import { createReducer } from './reducer';
import { initialState } from './initialState';
import * as A from './actions';
import { normalizeConfig } from '../support/config';
import { sequenceRng, ID_PATTERN } from '../support/ids';
import { findNode, locate, collectIds } from '../model/tree';
import { rawConfig, sampleTree } from '../test-utils/editor-config';

const config = normalizeConfig( rawConfig() );
// One id sequence for the whole file, so ids stay unique across reducers.
const rng = sequenceRng( 0x100 );
const make = () => createReducer( { elementMap: config.elementMap, rng } );
const run = ( state, ...actions ) => {
	const reducer = make();
	return actions.reduce( ( s, a, i ) => reducer( s, { at: i * 1000, ...a } ), state );
};
const loaded = () => run( initialState(), A.loadTree( sampleTree() ) );

describe( 'reducer: ui state', () => {
	it( 'loadTree resets history, selection and dirty', () => {
		const s0 = run( loaded(), A.select( 'n_00000c03' ), A.remove( 'n_00000c04' ) );
		expect( s0.dirty ).toBe( true );
		const s = run( s0, A.loadTree( sampleTree() ) );
		expect( s.tree ).toEqual( sampleTree() );
		expect( s.history.past ).toEqual( [] );
		expect( s.selectedId ).toBeNull();
		expect( s.dirty ).toBe( false );
		expect( run( initialState(), A.loadTree( 'junk' ) ).tree ).toEqual( { version: 1, root: [] } );
	} );

	it( 'loadTree with dirty: true (a converted page) stays unsaved', () => {
		const s = run( initialState(), A.loadTree( sampleTree(), { dirty: true } ) );
		expect( s.dirty ).toBe( true );
		expect( s.tree ).toEqual( sampleTree() );
		expect( s.history.past ).toEqual( [] );
		expect( run( initialState(), A.loadTree( sampleTree(), {} ) ).dirty ).toBe( false );
	} );

	it( 'select / hover only known ids; select opens the settings tab', () => {
		const s = run( loaded(), A.select( 'n_00000c03' ) );
		expect( s.selectedId ).toBe( 'n_00000c03' );
		expect( s.panelTab ).toBe( 'settings' );
		expect( run( s, A.select( 'n_deadbeef' ) ) ).toBe( s );
		const d = run( s, A.select( null ) );
		expect( d.selectedId ).toBeNull();
		expect( d.panelTab ).toBe( 'elements' );
		const h = run( s, A.hover( 'n_00000c02' ) );
		expect( h.hoverId ).toBe( 'n_00000c02' );
		expect( run( h, A.hover( 'n_deadbeef' ) ) ).toBe( h );
		expect( run( h, A.hover( null ) ).hoverId ).toBeNull();
	} );

	it( 'setDevice, panel tabs, settings tabs, navigator', () => {
		const s = loaded();
		expect( run( s, A.setDevice( 'tablet' ) ).device ).toBe( 'tablet' );
		expect( run( s, A.setDevice( 'tv' ) ) ).toBe( s );
		expect( run( s, A.setPanelTab( 'settings' ) ).panelTab ).toBe( 'settings' );
		expect( run( s, A.setPanelTab( 'x' ) ) ).toBe( s );
		expect( run( s, A.setSettingsTab( 'style' ) ).settingsTab ).toBe( 'style' );
		expect( run( s, A.setSettingsTab( 'x' ) ) ).toBe( s );
		expect( run( s, A.toggleNavigator() ).navigatorOpen ).toBe( true );
		expect( run( s, A.toggleNavigator(), A.toggleNavigator() ).navigatorOpen ).toBe( false );
		expect( run( s, A.toggleNavigator( false ) ).navigatorOpen ).toBe( false );
	} );

	it( 'toasts are numbered and capped', () => {
		let s = loaded();
		for ( let i = 0; i < 7; i++ ) {
			s = run( s, A.toast( 'm' + i, 'error' ) );
		}
		expect( s.toasts.map( ( t ) => t.message ) ).toEqual( [ 'm2', 'm3', 'm4', 'm5', 'm6' ] );
		const id = s.toasts[ 0 ].id;
		expect( run( s, A.dismissToast( id ) ).toasts ).toHaveLength( 4 );
	} );
} );

describe( 'reducer: insert', () => {
	it( 'inserts an element type at the end of a column and selects it', () => {
		const s = run( loaded(), A.insert( 'n_00000c05', 0, 'heading' ) );
		const col = findNode( s.tree, 'n_00000c05' );
		expect( col.children ).toHaveLength( 1 );
		const h = col.children[ 0 ];
		expect( h.type ).toBe( 'heading' );
		expect( h.id ).toMatch( ID_PATTERN );
		expect( h.content ).toEqual( { text: 'Heading', level: '2' } );
		expect( h.children ).toBeUndefined();
		expect( s.selectedId ).toBe( h.id );
		expect( s.dirty ).toBe( true );
		expect( s.revision ).toBe( loaded().revision + 1 );
		expect( s.history.past ).toHaveLength( 1 );
	} );

	it( 'a new container gets one 1/1 column', () => {
		const s = run( loaded(), A.insert( null, 0, 'container' ) );
		const c = s.tree.root[ 0 ];
		expect( c.type ).toBe( 'container' );
		expect( c.children.map( ( n ) => [ n.type, n.content.width ] ) ).toEqual( [ [ 'column', '1_1' ] ] );
		expect( s.tree.root ).toHaveLength( 2 );
	} );

	it( 'refuses hierarchy violations (same state object)', () => {
		const s = loaded();
		expect( run( s, A.insert( null, 0, 'heading' ) ) ).toBe( s );
		expect( run( s, A.insert( null, 0, 'column' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_00000c01', 0, 'heading' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_00000c02', 0, 'column' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_00000c03', 0, 'text' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_deadbeef', 0, 'text' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_00000c02', 0, 'nope' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_00000c02', 0, 'constructor' ) ) ).toBe( s );
		expect( run( s, A.insert( 'n_00000c02', 0, { type: 'container', children: [ { type: 'heading' } ] } ) ) ).toBe( s );
	} );

	it( 'inserts node objects, keeping free valid ids and replacing taken or invalid ones', () => {
		const node = {
			id: 'n_00000c03', // taken
			type: 'container',
			children: [ { id: 'n_0000abcd', type: 'column', children: [ { id: 'bad', type: 'text', content: { html: 'x' } } ] } ],
		};
		const s = run( loaded(), A.insert( null, 1, node ) );
		const c = s.tree.root[ 1 ];
		expect( c.id ).not.toBe( 'n_00000c03' );
		expect( c.children[ 0 ].id ).toBe( 'n_0000abcd' );
		expect( c.children[ 0 ].children[ 0 ].id ).toMatch( ID_PATTERN );
		expect( c.children[ 0 ].children[ 0 ].content ).toEqual( { html: 'x' } );
		expect( collectIds( s.tree ).size ).toBe( 8 );
		expect( node.id ).toBe( 'n_00000c03' ); // input untouched
	} );

	it( 'clamps the index and keeps order', () => {
		const s = run( loaded(), A.insert( 'n_00000c02', 1, 'button' ), A.insert( 'n_00000c02', 99, 'spacer' ), A.insert( 'n_00000c02', -5, 'divider' ) );
		expect( findNode( s.tree, 'n_00000c02' ).children.map( ( n ) => n.type ) ).toEqual( [ 'divider', 'heading', 'button', 'text', 'spacer' ] );
	} );

	it( 'insertPreset adds a container with the preset columns at the index', () => {
		const s = run( loaded(), A.insertPreset( '2_3-1_3', 0 ) );
		const c = s.tree.root[ 0 ];
		expect( c.type ).toBe( 'container' );
		expect( c.children.map( ( n ) => n.content.width ) ).toEqual( [ '2_3', '1_3' ] );
		expect( s.selectedId ).toBe( c.id );
		expect( run( loaded(), A.insertPreset( 'nope', 0 ) ) ).toEqual( loaded() );
	} );

	it( 'enforces the depth limit (14)', () => {
		// container > column > container > ... exactly n levels.
		const chain = ( n ) => {
			let node = null;
			for ( let level = n; level >= 1; level-- ) {
				node = { type: level % 2 ? 'container' : 'column', children: node ? [ node ] : [] };
			}
			return node;
		};
		const s = loaded();
		expect( run( s, A.insert( null, 0, chain( 14 ) ) ) ).not.toBe( s );
		expect( run( s, A.insert( null, 0, chain( 15 ) ) ) ).toBe( s );
		// Column n_00000c05 is at depth 2: a 12-level chain fits, 13 does not.
		expect( run( s, A.insert( 'n_00000c05', 0, chain( 12 ) ) ) ).not.toBe( s );
		expect( run( s, A.insert( 'n_00000c05', 0, chain( 13 ) ) ) ).toBe( s );
	} );

	it( 'enforces the node limit (2000)', () => {
		const columns = Array.from( { length: 999 }, () => ( { type: 'column', children: [] } ) );
		const big = { type: 'container', children: columns }; // 1000 nodes
		const s1 = run( initialState(), A.insert( null, 0, big ) );
		expect( s1.tree.root ).toHaveLength( 1 );
		const s2 = run( s1, A.insert( null, 1, big ) );
		expect( s2.tree.root ).toHaveLength( 2 ); // exactly 2000
		expect( run( s2, A.insert( null, 2, 'container' ) ) ).toBe( s2 );
		expect( run( s2, A.duplicate( s2.tree.root[ 0 ].children[ 0 ].id ) ) ).toBe( s2 );
	} );
} );

describe( 'reducer: remove, duplicate, move', () => {
	it( 'remove drops the subtree and clears selection inside it', () => {
		const s0 = run( loaded(), A.select( 'n_00000c03' ), A.hover( 'n_00000c04' ) );
		const s = run( s0, A.remove( 'n_00000c02' ) );
		expect( findNode( s.tree, 'n_00000c03' ) ).toBeNull();
		expect( s.selectedId ).toBeNull();
		expect( s.hoverId ).toBeNull();
		expect( run( s, A.remove( 'n_deadbeef' ) ) ).toBe( s );
	} );

	it( 'duplicate copies the subtree right after it with new ids and selects the copy', () => {
		const s = run( loaded(), A.duplicate( 'n_00000c02' ) );
		const c = s.tree.root[ 0 ];
		expect( c.children.map( ( n ) => n.id ) ).toEqual( [ 'n_00000c02', expect.stringMatching( ID_PATTERN ), 'n_00000c05' ] );
		const copy = c.children[ 1 ];
		expect( copy.children.map( ( n ) => n.content ) ).toEqual( [ { text: 'Hello', level: '2' }, { html: 'World' } ] );
		expect( collectIds( s.tree ).size ).toBe( 8 );
		expect( s.selectedId ).toBe( copy.id );
		expect( run( loaded(), A.duplicate( 'nope' ) ) ).toEqual( loaded() );
	} );

	it( 'move within a list (index counted before removal)', () => {
		const down = run( loaded(), A.move( 'n_00000c03', 'n_00000c02', 2 ) );
		expect( findNode( down.tree, 'n_00000c02' ).children.map( ( n ) => n.id ) ).toEqual( [ 'n_00000c04', 'n_00000c03' ] );
		const up = run( loaded(), A.move( 'n_00000c04', 'n_00000c02', 0 ) );
		expect( findNode( up.tree, 'n_00000c02' ).children.map( ( n ) => n.id ) ).toEqual( [ 'n_00000c04', 'n_00000c03' ] );
		const s = loaded();
		expect( run( s, A.move( 'n_00000c03', 'n_00000c02', 1 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_00000c03', 'n_00000c02', 0 ) ) ).toBe( s );
	} );

	it( 'move to another parent, and to the end with no index', () => {
		const s = run( loaded(), A.move( 'n_00000c03', 'n_00000c05' ) );
		expect( findNode( s.tree, 'n_00000c05' ).children.map( ( n ) => n.id ) ).toEqual( [ 'n_00000c03' ] );
		expect( locate( s.tree, 'n_00000c03' ).parent.id ).toBe( 'n_00000c05' );
		expect( s.history.past ).toHaveLength( 1 );
	} );

	it( 'move refuses hierarchy violations and cycles', () => {
		const s = loaded();
		expect( run( s, A.move( 'n_00000c03', null, 0 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_00000c02', 'n_00000c05', 0 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_00000c03', 'n_00000c04', 0 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_00000c01', 'n_00000c02', 0 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_00000c02', 'n_00000c02', 0 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_00000c03', 'n_deadbeef', 0 ) ) ).toBe( s );
		expect( run( s, A.move( 'n_deadbeef', 'n_00000c02', 0 ) ) ).toBe( s );
	} );

	it( 'a nested container may move into a column', () => {
		const s1 = run( loaded(), A.insert( null, 1, 'container' ) );
		const id = s1.tree.root[ 1 ].id;
		const s2 = run( s1, A.move( id, 'n_00000c05', 0 ) );
		expect( findNode( s2.tree, 'n_00000c05' ).children[ 0 ].id ).toBe( id );
		expect( s2.tree.root ).toHaveLength( 1 );
	} );
} );
