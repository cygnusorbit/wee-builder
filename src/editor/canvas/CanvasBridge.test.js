/**
 * CanvasBridge against a fake iframe window and a fake host window.
 */
import { createCanvasBridge, CANVAS_SOURCE } from './CanvasBridge';

function setup( { withCanvas = true } = {} ) {
	const calls = [];
	const frame = {};
	if ( withCanvas ) {
		frame.weeCanvas = {
			setContent: ( ...a ) => calls.push( [ 'setContent', ...a ] ),
			setSelection: ( ...a ) => calls.push( [ 'setSelection', ...a ] ),
			setHover: ( ...a ) => calls.push( [ 'setHover', ...a ] ),
		};
	}
	const listeners = {};
	const host = {
		location: { origin: 'http://localhost:8860' },
		addEventListener: ( type, fn ) => ( listeners[ type ] = fn ),
		removeEventListener: ( type, fn ) => {
			if ( listeners[ type ] === fn ) {
				delete listeners[ type ];
			}
		},
	};
	const events = [];
	const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: host, onEvent: ( d ) => events.push( d ) } );
	const post = ( data, extra = {} ) =>
		listeners.message && listeners.message( { source: frame, origin: 'http://localhost:8860', data, ...extra } );
	return { calls, frame, host, listeners, events, bridge, post };
}

describe( 'CanvasBridge', () => {
	it( 'calls the canvas API directly when it is ready', () => {
		const { bridge, calls } = setup();
		expect( bridge.setContent( '<p data-wee-id="n_1">x</p>', '.a{}' ) ).toBe( true );
		bridge.setSelection( 'n_1' );
		bridge.setHover( null );
		expect( calls ).toEqual( [
			[ 'setContent', '<p data-wee-id="n_1">x</p>', '.a{}' ],
			[ 'setSelection', 'n_1' ],
			[ 'setHover', null ],
		] );
	} );

	it( 'keeps the latest call per method until ready, then replays them', () => {
		const t = setup( { withCanvas: false } );
		expect( t.bridge.setContent( 'a', '' ) ).toBe( false );
		t.bridge.setContent( 'b', 'c' );
		t.bridge.setSelection( 'n_2' );
		const calls = [];
		t.frame.weeCanvas = {
			setContent: ( ...a ) => calls.push( [ 'setContent', ...a ] ),
			setSelection: ( ...a ) => calls.push( [ 'setSelection', ...a ] ),
			setHover: ( ...a ) => calls.push( [ 'setHover', ...a ] ),
		};
		t.post( { source: CANVAS_SOURCE, type: 'ready' } );
		expect( calls ).toEqual( [ [ 'setContent', 'b', 'c' ], [ 'setSelection', 'n_2' ] ] );
		t.bridge.ready();
		expect( calls ).toHaveLength( 2 ); // nothing pending any more
	} );

	it( 'passes canvas events on', () => {
		const { post, events } = setup();
		post( { source: CANVAS_SOURCE, type: 'select', id: 'n_1' } );
		post( { source: CANVAS_SOURCE, type: 'hover', id: null } );
		post( { source: CANVAS_SOURCE, type: 'contextmenu', id: 'n_1', x: 10, y: 20 } );
		post( { source: CANVAS_SOURCE, type: 'keydown', key: 'z', ctrlKey: true } );
		expect( events.map( ( e ) => e.type ) ).toEqual( [ 'select', 'hover', 'contextmenu', 'keydown' ] );
		expect( events[ 2 ] ).toMatchObject( { id: 'n_1', x: 10, y: 20 } );
	} );

	it( 'ignores messages from other windows, origins, sources or types', () => {
		const { post, events } = setup();
		post( { source: CANVAS_SOURCE, type: 'select', id: 'n_1' }, { source: {} } );
		post( { source: CANVAS_SOURCE, type: 'select', id: 'n_1' }, { origin: 'http://evil.test' } );
		post( { source: 'other', type: 'select', id: 'n_1' } );
		post( { source: CANVAS_SOURCE, type: 'eval', id: 'n_1' } );
		post( 'select' );
		post( null );
		expect( events ).toEqual( [] );
	} );

	it( 'destroy removes the listener and stops calls', () => {
		const { bridge, listeners, calls } = setup();
		bridge.destroy();
		expect( listeners.message ).toBeUndefined();
		expect( bridge.setContent( 'x', '' ) ).toBe( false );
		expect( calls ).toEqual( [] );
	} );
} );
