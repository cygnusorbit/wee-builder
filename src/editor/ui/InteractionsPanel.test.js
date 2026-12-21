import { listInteractions } from './InteractionsPanel';

describe( 'listInteractions (wee-patch-213-tests)', () => {
	it( 'lists motion in document order, one row per interaction', () => {
		const tree = [
			{ id: 'a', type: 'container', advanced: { fx: { animIn: 'fade-up', animDelay: 200 } }, children: [
				{ id: 'b', type: 'heading', advanced: { fx: { hoverFx: 'lift', parallax: 0 } } },
				{ id: 'c', type: 'text', advanced: {} },
			] },
			{ id: 'd', type: 'text', advanced: { fx: { parallax: 20, textReveal: 'words' } } },
		];
		expect( listInteractions( tree ).map( ( r ) => r.id + ':' + r.text ) ).toEqual( [
			'a:On scroll into view: Fade up',
			'b:On hover: Lift',
			'd:Text reveal: Words',
			'd:On scroll: Parallax 20',
		] );
	} );

	it( 'clearing the entrance animation clears its timing too', () => {
		const row = listInteractions( [ { id: 'a', type: 'text', advanced: { fx: { animIn: 'zoom-in' } } } ] )[ 0 ];
		expect( row.clear ).toEqual( [ 'animIn', 'animDelay', 'animDuration', 'animStagger', 'animRepeat' ] );
	} );

	it( 'ignores nodes without motion', () => {
		expect( listInteractions( [ { id: 'a', type: 'text' }, { id: 'b', type: 'text', advanced: { fx: { animIn: '' } } } ] ) ).toEqual( [] );
	} );
} );

describe( 'listInteractions: interactions list (wee-patch-217)', () => {
	it( 'lists the new interactions before the older motion fields of a node', () => {
		const rows = listInteractions( [ { id: 'a', type: 'text', advanced: { interactions: [ { trigger: 'hover', effect: 'scale' }, { trigger: 'view', type: 'out' } ], fx: { hoverFx: 'lift' } } } ] );
		expect( rows.map( ( r ) => r.text ) ).toEqual( [ 'On hover: Scale in', 'On scroll into view: Fade out', 'On hover: Lift' ] );
		expect( rows[ 1 ].ixIndex ).toBe( 1 );
		expect( rows[ 2 ].ixIndex ).toBeUndefined();
	} );
} );

// wee-patch-314: toggle + clear all
import { createElement } from '@wordpress/element';
import { InteractionsPanel, toggleRow } from './InteractionsPanel';
import { renderEditor, click, makeStore, act } from '../test-utils/editor-render';
import * as A from '../store/actions';

const treeWithMotion = () => ( {
	version: 1,
	root: [ { id: 'n_0000a001', type: 'container', content: {}, style: {}, advanced: { interactions: [ { trigger: 'hover', effect: 'scale' } ], fx: { hoverFx: 'lift', animIn: 'fade-up', animDelay: 200 } }, children: [
		{ id: 'n_0000a002', type: 'heading', content: {}, style: {}, advanced: { fx: { textReveal: 'words' } }, children: [] },
	] } ],
} );

describe( 'Interactions panel: switch rows on and off (wee-patch-314)', () => {
	it( 'rows carry off flags for interactions and for older motion', () => {
		const tree = treeWithMotion().root;
		tree[ 0 ].advanced.interactions[ 0 ].off = true;
		tree[ 0 ].advanced.fxOff = [ 'hoverFx' ];
		const rows = listInteractions( tree );
		expect( rows.map( ( r ) => r.key + ':' + r.off ) ).toEqual( [ 'ix0:true', 'animIn:false', 'hoverFx:true', 'textReveal:false' ] );
	} );

	it( 'toggleRow flips an interaction and an older motion row', () => {
		const rows = listInteractions( treeWithMotion().root );
		expect( toggleRow( rows[ 0 ] ).patch.interactions[ 0 ].off ).toBe( true );
		expect( toggleRow( rows[ 2 ] ).patch.fxOff ).toEqual( [ 'hoverFx' ] );
		expect( toggleRow( { ...rows[ 2 ], off: true, fxOff: [ 'hoverFx' ] } ).patch.fxOff ).toEqual( [] );
	} );

	it( 'the switch turns an effect off in the document, and back on', () => {
		const { store, config } = makeStore( { tree: treeWithMotion() } );
		const r = renderEditor( createElement( InteractionsPanel ), { store, config } );
		const switches = () => r.container.querySelectorAll( 'button[role="switch"]' );
		expect( switches() ).toHaveLength( 4 );
		click( switches()[ 2 ] );
		expect( store.getState().tree.root[ 0 ].advanced.fxOff ).toEqual( [ 'hoverFx' ] );
		expect( switches()[ 2 ].getAttribute( 'aria-checked' ) ).toBe( 'false' );
		click( switches()[ 2 ] );
		expect( store.getState().tree.root[ 0 ].advanced.fxOff ).toBeUndefined();
		r.unmount();
	} );

	it( 'Clear all asks first, then removes every effect in one undo step', () => {
		const { store, config } = makeStore( { tree: treeWithMotion() } );
		const r = renderEditor( createElement( InteractionsPanel ), { store, config } );
		click( r.container.querySelector( '.wee-ix-panel__clear' ) );
		expect( r.container.querySelector( '.wee-ix-confirm' ) ).not.toBeNull();
		click( r.container.querySelector( '.wee-ix-confirm__no' ) );
		expect( r.container.querySelector( '.wee-ix-confirm' ) ).toBeNull();
		click( r.container.querySelector( '.wee-ix-panel__clear' ) );
		click( r.container.querySelector( '.wee-ix-confirm__yes' ) );
		const root = store.getState().tree.root[ 0 ];
		expect( root.advanced.interactions ).toBeUndefined();
		expect( root.advanced.fx ).toBeUndefined();
		expect( store.getState().tree.root[ 0 ].children[ 0 ].advanced.fx ).toBeUndefined();
		expect( r.container.querySelector( '.wee-panel__empty' ) ).not.toBeNull();
		act( () => {
			store.dispatch( A.undo() );
		} );
		expect( store.getState().tree.root[ 0 ].advanced.interactions ).toHaveLength( 1 );
		r.unmount();
	} );
} );
