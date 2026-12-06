import { createDragSession, dragAction } from './dragSession';
import { createDragHub } from './dragHub';
import { normalizeConfig } from '../support/config';
import { rawConfig, sampleTree } from '../test-utils/editor-config';
import { T } from '../store/actions';

const { elementMap } = normalizeConfig( rawConfig() );
const RECTS = [
	{ id: 'n_00000c01', x: 0, y: 0, w: 1000, h: 300 },
	{ id: 'n_00000c02', x: 0, y: 0, w: 500, h: 300 },
	{ id: 'n_00000c03', x: 10, y: 10, w: 480, h: 50 },
	{ id: 'n_00000c04', x: 10, y: 70, w: 480, h: 50 },
	{ id: 'n_00000c05', x: 500, y: 0, w: 500, h: 300 },
];

describe( 'dragAction', () => {
	it( 'new elements insert, wrapped ones get a container, presets only at the root', () => {
		expect( dragAction( { parentId: 'p', index: 1 }, { types: [ 'heading' ], isNew: true }, elementMap ) ).toMatchObject( { type: T.INSERT, parentId: 'p', index: 1, node: 'heading' } );
		const wrapped = dragAction( { parentId: null, index: 2, wrap: true }, { types: [ 'text' ], isNew: true }, elementMap );
		expect( wrapped.node.type ).toBe( 'container' );
		expect( wrapped.node.children[ 0 ].children[ 0 ].type ).toBe( 'text' );
		expect( dragAction( { parentId: null, index: 0 }, { types: [ 'container' ], isNew: true, preset: '1_2-1_2' }, elementMap ) ).toMatchObject( { type: T.INSERT_PRESET, key: '1_2-1_2', index: 0 } );
		expect( dragAction( { parentId: 'p', index: 0 }, { types: [ 'container' ], isNew: true, preset: 'x' }, elementMap ) ).toBeNull();
	} );

	it( 'existing nodes move (one or many)', () => {
		expect( dragAction( { parentId: 'p', index: 0 }, { types: [ 'heading' ], ids: [ 'a' ] }, elementMap ) ).toMatchObject( { type: T.MOVE, id: 'a' } );
		expect( dragAction( { parentId: 'p', index: 0 }, { types: [ 'heading', 'text' ], ids: [ 'a', 'b' ] }, elementMap ) ).toMatchObject( { type: T.MOVE_MANY, ids: [ 'a', 'b' ] } );
		expect( dragAction( null, { types: [ 'heading' ], ids: [ 'a' ] }, elementMap ) ).toBeNull();
	} );
} );

describe( 'drag session', () => {
	it( 'reports the indicator on move and dispatches on end', () => {
		const reports = [];
		const getRects = jest.fn( () => RECTS );
		const s = createDragSession( {
			getTree: sampleTree,
			getRects,
			elementMap,
			dragged: { types: [ 'image' ], isNew: true },
			onIndicator: ( ind, allowed ) => reports.push( [ ind && ind.kind, allowed ] ),
		} );
		expect( s.move( { x: 700, y: 100 } ) ).toMatchObject( { parentId: 'n_00000c05', index: 0 } );
		s.move( { x: 100, y: 20 } );
		expect( getRects ).toHaveBeenCalledTimes( 1 );
		const dispatch = jest.fn();
		expect( s.end( dispatch ) ).toMatchObject( { type: T.INSERT, parentId: 'n_00000c02', index: 0 } );
		expect( dispatch ).toHaveBeenCalledTimes( 1 );
		expect( reports ).toEqual( [ [ 'inside', true ], [ 'line', true ], [ null, true ] ] );
	} );

	it( 'a refused target reports not-allowed and the end dispatches nothing', () => {
		const reports = [];
		const s = createDragSession( {
			getTree: sampleTree,
			getRects: () => RECTS,
			elementMap,
			dragged: { types: [ 'heading' ], ids: [ 'n_00000c03' ] },
			onIndicator: ( ind, allowed ) => reports.push( allowed ),
		} );
		expect( s.move( { x: 100, y: 900 } ) ).toBeNull();
		const dispatch = jest.fn();
		expect( s.end( dispatch ) ).toBeNull();
		expect( dispatch ).not.toHaveBeenCalled();
		expect( reports[ 0 ] ).toBe( false );
	} );

	it( 'refresh() re-reads the rects, cancel() clears the target', () => {
		const getRects = jest.fn( () => RECTS );
		const s = createDragSession( { getTree: sampleTree, getRects, elementMap, dragged: { types: [ 'image' ], isNew: true } } );
		s.move( { x: 700, y: 100 } );
		s.refresh();
		s.move( { x: 700, y: 100 } );
		expect( getRects ).toHaveBeenCalledTimes( 2 );
		s.cancel();
		expect( s.target() ).toBeNull();
	} );
} );

describe( 'drag hub', () => {
	it( 'forwards panel drags to the zone and tracks state', () => {
		const hub = createDragHub();
		const zone = { begin: jest.fn(), move: jest.fn( () => true ), end: jest.fn( () => true ), cancel: jest.fn() };
		const off = hub.setZone( zone );
		const seen = [];
		hub.subscribe( () => seen.push( hub.getState().allowed ) );
		hub.begin( { label: 'Heading' }, { x: 1, y: 1 } );
		hub.move( { x: 5, y: 5 } );
		expect( hub.getState().allowed ).toBe( true );
		expect( hub.end( { x: 5, y: 5 } ) ).toBe( true );
		expect( hub.getState().drag ).toBeNull();
		expect( zone.begin ).toHaveBeenCalled();
		hub.begin( { label: 'x' } );
		hub.cancel();
		expect( zone.cancel ).toHaveBeenCalled();
		off();
		hub.begin( { label: 'y' } );
		expect( hub.end( { x: 0, y: 0 } ) ).toBe( false );
		expect( seen.length ).toBeGreaterThan( 3 );
	} );
} );
