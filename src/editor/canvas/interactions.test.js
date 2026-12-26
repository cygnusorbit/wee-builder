/**
 * Canvas interactions (P3) with a fake bridge: selection toggles, toolbar
 * actions, inline commits, drag from the canvas handle and from the panel
 * zone, column resize.
 */
import { createCanvasInteractions, editableMap, canvasStrings } from './interactions';
import { select } from '../store/actions';
import { makeStore } from '../test-utils/editor-render';
import { sampleTree } from '../test-utils/editor-config';
import { locate, findNode } from '../model/tree';

const RECTS = [
	{ id: 'n_00000c01', x: 0, y: 0, w: 1000, h: 300 },
	{ id: 'n_00000c02', x: 0, y: 0, w: 500, h: 300 },
	{ id: 'n_00000c03', x: 10, y: 10, w: 480, h: 50 },
	{ id: 'n_00000c04', x: 10, y: 70, w: 480, h: 50 },
	{ id: 'n_00000c05', x: 500, y: 0, w: 500, h: 300 },
];

function setup( scale ) {
	const { store, config } = makeStore( { tree: sampleTree() } );
	const calls = [];
	const bridge = {
		getRects: () => RECTS,
		viewport: () => ( { w: 1000, h: 800 } ),
		scrollBy: ( dy ) => calls.push( [ 'scrollBy', dy ] ),
		setDropIndicator: ( ind, allowed ) => calls.push( [ 'indicator', ind && ind.kind, allowed ] ),
		setDragging: ( on ) => calls.push( [ 'dragging', on ] ),
		setResizePreview: ( p ) => calls.push( [ 'preview', p ] ),
	};
	const menus = [];
	const keys = [];
	const x = createCanvasInteractions( {
		store,
		config,
		bridge,
		getFrameRect: () => ( { left: 100, top: 50, right: 1100, bottom: 850 } ),
		getScale: scale ? () => scale : undefined,
		onContextMenu: ( m ) => menus.push( m ),
		onCanvasKey: ( e ) => keys.push( e.key ),
	} );
	return { store, config, x, calls, menus, keys };
}
const kids = ( store, id ) => locate( store.getState().tree, id ).node.children.map( ( c ) => c.id );

describe( 'canvas interactions', () => {
	it( 'select, toggle select, hover, context menu, keys', () => {
		const { store, x, menus, keys } = setup();
		x.onEvent( { type: 'select', id: 'n_00000c03' } );
		x.onEvent( { type: 'select', id: 'n_00000c04', toggle: true } );
		expect( store.getState().selectedIds ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
		x.onEvent( { type: 'contextmenu', id: 'n_00000c04', x: 5, y: 6 } );
		expect( menus ).toEqual( [ { id: 'n_00000c04', x: 105, y: 56 } ] );
		// Right click inside the selection keeps it.
		expect( store.getState().selectedIds ).toHaveLength( 2 );
		x.onEvent( { type: 'hover', id: 'n_00000c05' } );
		expect( store.getState().hoverId ).toBe( 'n_00000c05' );
		x.onEvent( { type: 'keydown', key: 'Delete' } );
		expect( keys ).toEqual( [ 'Delete' ] );
	} );

	it( 'scaled frame (P5): the context menu and panel drags convert points with the scale', () => {
		const { store, x, menus, calls } = setup( 0.5 );
		x.onEvent( { type: 'contextmenu', id: 'n_00000c04', x: 200, y: 100 } );
		expect( menus ).toEqual( [ { id: 'n_00000c04', x: 200, y: 100 } ] );

		// Host (450, 100) = canvas (700, 100) at scale 0.5: inside column n_00000c05
		// (1:1 it would be canvas (350, 50), inside the other column).
		x.zone.begin( { dragged: { types: [ 'image' ], isNew: true } } );
		expect( x.zone.move( { x: 450, y: 100 } ) ).toBe( true );
		expect( x.zone.end( { x: 450, y: 100 } ) ).toBe( true );
		expect( findNode( store.getState().tree, kids( store, 'n_00000c05' )[ 0 ] ).type ).toBe( 'image' );
		expect( kids( store, 'n_00000c02' ) ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
		expect( calls.filter( ( c ) => c[ 0 ] === 'dragging' ) ).toEqual( [ [ 'dragging', true ], [ 'dragging', false ] ] );
	} );

	it( 'an inline link request goes to onLinkRequest (P5); without it the canvas is answered with cancel', () => {
		const { store, config } = makeStore( { tree: sampleTree() } );
		const answers = [];
		const requests = [];
		const bridge = { applyLink: ( r ) => answers.push( r ) };
		const base = { store, config, bridge, getFrameRect: () => null };
		createCanvasInteractions( { ...base, onLinkRequest: ( r ) => requests.push( r ) } ).onEvent( {
			type: 'inline',
			phase: 'link',
			id: 'n_00000c04',
			href: '/x',
			newTab: true,
			hasLink: true,
		} );
		expect( requests ).toEqual( [ { id: 'n_00000c04', href: '/x', newTab: true, hasLink: true } ] );
		expect( answers ).toEqual( [] );
		createCanvasInteractions( base ).onEvent( { type: 'inline', phase: 'link', id: 'n_00000c04' } );
		expect( answers ).toEqual( [ null ] );
		// A link request changes nothing in the tree.
		expect( store.getState().history.past ).toHaveLength( 0 );
	} );

	it( 'toolbar: duplicate, delete (whole selection), add after, add column, add into', () => {
		const { store, x } = setup();
		x.onEvent( { type: 'toolbar', action: 'duplicate', id: 'n_00000c03' } );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 3 );
		store.dispatch( select( 'n_00000c03' ) );
		store.dispatch( select( 'n_00000c04', 'toggle' ) );
		x.onEvent( { type: 'toolbar', action: 'delete', id: 'n_00000c03' } );
		expect( kids( store, 'n_00000c02' ) ).toHaveLength( 1 );

		x.onEvent( { type: 'toolbar', action: 'add-column', id: 'n_00000c02' } );
		expect( kids( store, 'n_00000c01' ) ).toHaveLength( 3 );
		x.onEvent( { type: 'toolbar', action: 'add', id: 'n_00000c01' } );
		expect( store.getState().tree.root ).toHaveLength( 2 );

		const remaining = kids( store, 'n_00000c02' )[ 0 ];
		x.onEvent( { type: 'toolbar', action: 'add', id: remaining } );
		expect( store.getState().insertTarget ).toEqual( { parentId: 'n_00000c02', index: 1 } );
		expect( store.getState().panelTab ).toBe( 'elements' );
		x.onEvent( { type: 'toolbar', action: 'add-into', id: 'n_00000c05' } );
		expect( store.getState().insertTarget ).toEqual( { parentId: 'n_00000c05', index: 0 } );
	} );

	it( 'inline commits are sanitised; unchanged values are ignored', () => {
		const { store, x } = setup();
		x.onEvent( { type: 'inline', phase: 'start', id: 'n_00000c04', field: 'html' } );
		expect( store.getState().selectedId ).toBe( 'n_00000c04' );
		x.onEvent( { type: 'inline', phase: 'commit', id: 'n_00000c04', field: 'html', value: 'New <b onclick="x">bold</b><script>bad()</script>' } );
		expect( findNode( store.getState().tree, 'n_00000c04' ).content.html ).toBe( 'New <b>bold</b>' );
		x.onEvent( { type: 'inline', phase: 'commit', id: 'n_00000c03', field: 'text', value: '  Big\n title ' } );
		expect( findNode( store.getState().tree, 'n_00000c03' ).content.text ).toBe( 'Big title' );
		const past = store.getState().history.past.length;
		x.onEvent( { type: 'inline', phase: 'commit', id: 'n_00000c03', field: 'text', value: 'Big title' } );
		x.onEvent( { type: 'inline', phase: 'commit', id: 'n_00000c03', field: 'nope', value: 'x' } );
		x.onEvent( { type: 'inline', phase: 'cancel', id: 'n_00000c03', field: 'text' } );
		expect( store.getState().history.past ).toHaveLength( past );
	} );

	it( 'drag from the canvas handle moves the node and draws the indicator', () => {
		const { store, x, calls } = setup();
		x.onEvent( { type: 'dragstart', id: 'n_00000c03', x: 20, y: 20 } );
		x.onEvent( { type: 'dragmove', x: 700, y: 100 } );
		x.onEvent( { type: 'dragend', x: 700, y: 100 } );
		expect( kids( store, 'n_00000c05' ) ).toEqual( [ 'n_00000c03' ] );
		expect( calls ).toContainEqual( [ 'indicator', 'inside', true ] );
		expect( calls[ 0 ] ).toEqual( [ 'dragging', true ] );
		expect( calls ).toContainEqual( [ 'dragging', false ] );
	} );

	it( 'a cancelled drag changes nothing; drags near the edge scroll the canvas', () => {
		const { store, x, calls } = setup();
		const before = store.getState().tree;
		x.onEvent( { type: 'dragstart', id: 'n_00000c03', x: 20, y: 20 } );
		x.onEvent( { type: 'dragmove', x: 700, y: 790 } );
		x.onEvent( { type: 'dragend', x: 700, y: 100, cancelled: true } );
		expect( store.getState().tree ).toBe( before );
		expect( calls ).toContainEqual( [ 'scrollBy', 24 ] );
	} );

	it( 'a multi-selection of siblings is dragged together', () => {
		const { store, x } = setup();
		store.dispatch( select( 'n_00000c03' ) );
		store.dispatch( select( 'n_00000c04', 'toggle' ) );
		x.onEvent( { type: 'dragstart', id: 'n_00000c04', x: 20, y: 80 } );
		x.onEvent( { type: 'dragend', x: 700, y: 100 } );
		expect( kids( store, 'n_00000c05' ) ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
	} );

	it( 'panel drags drop through the zone in host coordinates', () => {
		const { store, x } = setup();
		x.zone.begin( { dragged: { types: [ 'image' ], isNew: true } } );
		expect( x.zone.move( { x: 50, y: 50 } ) ).toBe( false );
		expect( x.zone.move( { x: 800, y: 150 } ) ).toBe( true );
		expect( x.zone.end( { x: 800, y: 150 } ) ).toBe( true );
		expect( findNode( store.getState().tree, kids( store, 'n_00000c05' )[ 0 ] ).type ).toBe( 'image' );
		x.zone.begin( { dragged: { types: [ 'image' ], isNew: true } } );
		expect( x.zone.end( { x: 5, y: 5 } ) ).toBe( false );
		x.zone.begin( { dragged: { types: [ 'image' ], isNew: true } } );
		x.zone.cancel();
		expect( x.isDragging() ).toBe( false );
	} );

	it( 'column resize previews while moving and commits one undo step at the end', () => {
		const { store, x, calls } = setup();
		x.onEvent( { type: 'resize', phase: 'move', id: 'n_00000c02', deltaFraction: 0.2 } );
		expect( calls.pop() ).toEqual( [ 'preview', { widths: { n_00000c02: '2_3', n_00000c05: '1_3' }, label: '2/3 | 1/3', anchor: 'n_00000c02' } ] );
		const past = store.getState().history.past.length;
		x.onEvent( { type: 'resize', phase: 'end', id: 'n_00000c02', deltaFraction: 0.2 } );
		expect( findNode( store.getState().tree, 'n_00000c02' ).content.width ).toBe( '2_3' );
		expect( findNode( store.getState().tree, 'n_00000c05' ).content.width ).toBe( '1_3' );
		expect( store.getState().history.past ).toHaveLength( past + 1 );
		x.onEvent( { type: 'resize', phase: 'cancel', id: 'n_00000c02', deltaFraction: 0.4 } );
		expect( calls.pop() ).toEqual( [ 'preview', null ] );
	} );

	it( 'corner resize saves and resets the max width of the element', () => {
		const { store, x } = setup();
		x.onEvent( { type: 'resize', phase: 'end', id: 'n_00000c03', maxWidth: 480.4 } );
		expect( findNode( store.getState().tree, 'n_00000c03' ).style.desktop.maxWidth ).toBe( '480px' );
		x.onEvent( { type: 'resize', phase: 'end', id: 'n_00000c03', maxWidth: null } );
		expect( findNode( store.getState().tree, 'n_00000c03' ).style.desktop?.maxWidth ).toBeUndefined();
	} );

	it( 'editableMap and strings', () => {
		const { config } = setup();
		expect( editableMap( config.elements ) ).toEqual( {
			heading: { field: 'text', mode: 'plain' },
			text: { field: 'html', mode: 'rich' },
			button: { field: 'text', mode: 'plain' },
		} );
		Object.values( canvasStrings() ).forEach( ( s ) => expect( typeof s ).toBe( 'string' ) );
	} );
} );
