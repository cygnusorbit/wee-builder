/**
 * Reducer: content/style/advanced edits, undo/redo with coalescing, saving.
 */
import { createReducer } from './reducer';
import { initialState } from './initialState';
import * as A from './actions';
import { normalizeConfig } from '../support/config';
import { sequenceRng } from '../support/ids';
import { findNode } from '../model/tree';
import { rawConfig, sampleTree } from '../test-utils/editor-config';

const config = normalizeConfig( rawConfig() );
const reducer = createReducer( { elementMap: config.elementMap, rng: sequenceRng( 0x100 ) } );
const at = ( action, time ) => ( { ...action, at: time } );
const loaded = () => reducer( initialState(), at( A.loadTree( sampleTree() ), 0 ) );
const H = 'n_00000c03';

describe( 'reducer: edits', () => {
	it( 'updateContent merges the patch', () => {
		const s = reducer( loaded(), at( A.updateContent( H, { text: 'Hi' } ), 0 ) );
		expect( findNode( s.tree, H ).content ).toEqual( { text: 'Hi', level: '2' } );
		expect( s.dirty ).toBe( true );
		expect( reducer( s, at( A.updateContent( H, { text: 'Hi' } ), 1 ) ) ).toBe( s );
		expect( reducer( s, at( A.updateContent( 'nope', { text: 'x' } ), 1 ) ) ).toBe( s );
		expect( reducer( s, at( A.updateContent( H, null ), 1 ) ) ).toBe( s );
	} );

	it( 'updateStyle writes per device and removes empty values', () => {
		let s = reducer( loaded(), at( A.updateStyle( H, 'tablet', { fontSize: '20px', color: '#f00' } ), 0 ) );
		expect( findNode( s.tree, H ).style ).toEqual( { tablet: { fontSize: '20px', color: '#f00' } } );
		s = reducer( s, at( A.updateStyle( H, 'desktop', { padding: { top: '4px' } } ), 1000 ) );
		expect( findNode( s.tree, H ).style.desktop ).toEqual( { padding: { top: '4px' } } );
		s = reducer( s, at( A.updateStyle( H, 'tablet', { fontSize: '', color: null } ), 2000 ) );
		expect( findNode( s.tree, H ).style ).toEqual( { desktop: { padding: { top: '4px' } } } );
		expect( reducer( s, at( A.updateStyle( H, 'tv', { color: 'red' } ), 3000 ) ) ).toBe( s );
	} );

	it( 'updateAdvanced keeps hideOn in device order and only strings for id/class', () => {
		const s = reducer( loaded(), at( A.updateAdvanced( H, { hideOn: [ 'mobile', 'desktop', 'tv' ], cssId: 'hero', cssClass: 'a b', other: 1 } ), 0 ) );
		expect( findNode( s.tree, H ).advanced ).toEqual( { hideOn: [ 'desktop', 'mobile' ], cssId: 'hero', cssClass: 'a b' } );
		expect( reducer( s, at( A.updateAdvanced( H, { cssId: 5 } ), 1 ) ) ).toBe( s );
	} );

	it( 'updateAdvanced stores, replaces and clears dynamic bindings', () => {
		let s = reducer( loaded(), at( A.updateAdvanced( H, { dynamic: { text: { tag: 'post_title', args: {} }, 'bad key': { tag: 'x' } } } ), 0 ) );
		expect( findNode( s.tree, H ).advanced.dynamic ).toEqual( { text: { tag: 'post_title', args: {} } } );
		s = reducer( s, at( A.updateAdvanced( H, { cssId: 'a' } ), 1000 ) );
		expect( findNode( s.tree, H ).advanced.dynamic ).toEqual( { text: { tag: 'post_title', args: {} } } );
		s = reducer( s, at( A.updateAdvanced( H, { dynamic: {} } ), 2000 ) );
		expect( findNode( s.tree, H ).advanced ).not.toHaveProperty( 'dynamic' );
	} );
} );

describe( 'reducer: undo / redo', () => {
	it( 'undo and redo every structural change', () => {
		const s0 = loaded();
		const s1 = reducer( s0, at( A.remove( 'n_00000c04' ), 0 ) );
		const s2 = reducer( s1, at( A.insert( 'n_00000c05', 0, 'text' ), 10 ) );
		const u1 = reducer( s2, at( A.undo(), 20 ) );
		expect( u1.tree ).toBe( s1.tree );
		const u2 = reducer( u1, at( A.undo(), 30 ) );
		expect( u2.tree ).toBe( s0.tree );
		expect( reducer( u2, at( A.undo(), 40 ) ) ).toBe( u2 );
		const r1 = reducer( u2, at( A.redo(), 50 ) );
		expect( r1.tree ).toBe( s1.tree );
		const r2 = reducer( r1, at( A.redo(), 60 ) );
		expect( r2.tree ).toBe( s2.tree );
		expect( reducer( r2, at( A.redo(), 70 ) ) ).toBe( r2 );
		expect( r2.dirty ).toBe( true );
	} );

	it( 'undo clears a selection that no longer exists', () => {
		const s1 = reducer( loaded(), at( A.insert( 'n_00000c05', 0, 'text' ), 0 ) );
		expect( s1.selectedId ).not.toBeNull();
		const u = reducer( s1, at( A.undo(), 10 ) );
		expect( u.selectedId ).toBeNull();
	} );

	it( 'rapid edits of the same field coalesce (500 ms window, injected time)', () => {
		let s = loaded();
		s = reducer( s, at( A.updateContent( H, { text: 'H' } ), 1000 ) );
		s = reducer( s, at( A.updateContent( H, { text: 'He' } ), 1200 ) );
		s = reducer( s, at( A.updateContent( H, { text: 'Hel' } ), 1650 ) );
		expect( s.history.past ).toHaveLength( 1 );
		s = reducer( s, at( A.updateContent( H, { text: 'Hell' } ), 2200 ) ); // > 500 ms since last edit
		expect( s.history.past ).toHaveLength( 2 );
		s = reducer( s, at( A.updateContent( H, { level: '3' } ), 2300 ) ); // other field
		expect( s.history.past ).toHaveLength( 3 );
		s = reducer( s, at( A.updateStyle( H, 'desktop', { color: '#000' } ), 2350 ) );
		s = reducer( s, at( A.updateStyle( H, 'desktop', { color: '#111' } ), 2400 ) );
		s = reducer( s, at( A.updateStyle( H, 'tablet', { color: '#111' } ), 2450 ) ); // other device
		expect( s.history.past ).toHaveLength( 5 );
		s = reducer( s, at( A.updateContent( 'n_00000c04', { html: 'x' } ), 2500 ) );
		s = reducer( s, at( A.updateContent( 'n_00000c04', { html: 'xy' } ), 2600 ) );
		expect( s.history.past ).toHaveLength( 6 );
		const u = reducer( s, at( A.undo(), 2700 ) );
		expect( findNode( u.tree, 'n_00000c04' ).content.html ).toBe( 'World' );
		// After an undo the next edit never merges into an older step.
		const e = reducer( u, at( A.updateContent( 'n_00000c04', { html: 'z' } ), 2750 ) );
		expect( e.history.past ).toHaveLength( 6 );
		expect( e.history.future ).toHaveLength( 0 );
	} );

	it( 'structural actions never coalesce', () => {
		let s = loaded();
		s = reducer( s, at( A.insert( 'n_00000c05', 0, 'text' ), 0 ) );
		s = reducer( s, at( A.insert( 'n_00000c05', 0, 'text' ), 1 ) );
		expect( s.history.past ).toHaveLength( 2 );
	} );
} );

describe( 'reducer: saving', () => {
	it( 'setSaving and markSaved for the same revision clear dirty', () => {
		const s1 = reducer( loaded(), at( A.updateContent( H, { text: 'x' } ), 0 ) );
		const saving = reducer( s1, A.setSaving( true ) );
		expect( saving.saving ).toBe( true );
		const done = reducer( saving, A.markSaved( s1.revision ) );
		expect( done.dirty ).toBe( false );
		expect( done.saving ).toBe( false );
		expect( done.tree ).toBe( s1.tree );
	} );

	it( 'edits made during a save keep the document dirty', () => {
		const s1 = reducer( loaded(), at( A.updateContent( H, { text: 'x' } ), 0 ) );
		const saving = reducer( s1, A.setSaving( true ) );
		const edited = reducer( saving, at( A.updateContent( H, { text: 'xy' } ), 10 ) );
		const done = reducer( edited, A.markSaved( s1.revision, s1.tree ) );
		expect( done.dirty ).toBe( true );
		expect( done.saving ).toBe( false );
		expect( findNode( done.tree, H ).content.text ).toBe( 'xy' );
	} );

	it( 'markSaved adopts the server tree when it differs', () => {
		const s1 = reducer( loaded(), at( A.updateContent( H, { text: 'x' } ), 0 ) );
		const server = JSON.parse( JSON.stringify( s1.tree ) );
		server.root[ 0 ].content.columnGap = 20;
		const done = reducer( s1, A.markSaved( s1.revision, server ) );
		expect( done.tree ).toEqual( server );
		const same = reducer( s1, A.markSaved( s1.revision, JSON.parse( JSON.stringify( s1.tree ) ) ) );
		expect( same.tree ).toBe( s1.tree );
	} );

	it( 'a failed save keeps dirty and records the error', () => {
		const s1 = reducer( loaded(), at( A.updateContent( H, { text: 'x' } ), 0 ) );
		const failed = reducer( reducer( s1, A.setSaving( true ) ), A.setSaving( false, 'Nope' ) );
		expect( failed.saveError ).toBe( 'Nope' );
		expect( failed.dirty ).toBe( true );
		expect( reducer( failed, A.setSaving( true ) ).saveError ).toBeNull();
	} );
} );

describe( 'reducer: hidden layers', () => {
	const off = [ { i: 0, v: '1px 1px 0px 0px #000' } ];
	it( 'stores hidden layers under "<device>:<prop>" in one step and clears them', () => {
		let s = reducer( loaded(), at( A.updateStyle( H, 'desktop', { boxShadow: '2px 2px 0px 0px #111' }, { boxShadow: off } ), 0 ) );
		expect( findNode( s.tree, H ).advanced.layersOff ).toEqual( { 'desktop:boxShadow': off } );
		expect( findNode( s.tree, H ).style.desktop.boxShadow ).toBe( '2px 2px 0px 0px #111' );
		s = reducer( s, at( A.updateStyle( H, 'desktop', { boxShadow: null }, { boxShadow: [] } ), 1000 ) );
		expect( findNode( s.tree, H ).advanced.layersOff ).toBeUndefined();
		s = reducer( s, at( A.undo(), 2000 ) );
		expect( findNode( s.tree, H ).advanced.layersOff ).toEqual( { 'desktop:boxShadow': off } );
	} );
	it( 'ignores malformed hidden entries and leaves old actions untouched', () => {
		const bad = reducer( loaded(), at( A.updateStyle( H, 'desktop', { color: '#f00' }, { color: [ { i: -1, v: 'x' }, { i: 0, v: '' }, null ] } ), 0 ) );
		expect( findNode( bad.tree, H ).advanced && findNode( bad.tree, H ).advanced.layersOff ).toBeFalsy();
		expect( A.updateStyle( H, 'tablet', { a: 1 } ) ).toEqual( { type: A.T.UPDATE_STYLE, id: H, device: 'tablet', patch: { a: 1 } } );
	} );
} );


describe( 'reducer: class manager', () => {
	it( 'renames and deletes a class on every element in one undoable step', () => {
		let s = reducer( loaded(), at( A.updateAdvanced( H, { cssClass: 'hero big' } ), 0 ) );
		s = reducer( s, at( A.renameClass( 'big', 'huge' ), 5000 ) );
		expect( findNode( s.tree, H ).advanced.cssClass ).toBe( 'hero huge' );
		expect( reducer( s, at( A.renameClass( 'nope', 'x' ), 6000 ) ) ).toBe( s );
		s = reducer( s, at( A.deleteClass( 'hero' ), 7000 ) );
		expect( findNode( s.tree, H ).advanced.cssClass ).toBe( 'huge' );
		s = reducer( s, at( A.undo(), 8000 ) );
		expect( findNode( s.tree, H ).advanced.cssClass ).toBe( 'hero huge' );
	} );
} );
