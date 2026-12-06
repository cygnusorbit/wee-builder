/**
 * CanvasBridge (P3): new methods (kept until ready or called at once) and
 * new event types.
 */
import { createCanvasBridge, CANVAS_SOURCE, EVENT_TYPES } from './CanvasBridge';

function setup( canvas ) {
	const frame = canvas ? { weeCanvas: canvas } : {};
	let listener = null;
	const host = {
		location: { origin: 'http://localhost:8860' },
		addEventListener: ( type, fn ) => ( listener = fn ),
		removeEventListener: () => ( listener = null ),
	};
	const events = [];
	const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: host, onEvent: ( d ) => events.push( d ) } );
	const post = ( data ) => listener && listener( { source: frame, origin: 'http://localhost:8860', data: { source: CANVAS_SOURCE, ...data } } );
	return { frame, bridge, events, post };
}

describe( 'CanvasBridge (P3)', () => {
	it( 'passes the new event types on', () => {
		const { post, events } = setup( {} );
		[ 'toolbar', 'inline', 'dragstart', 'dragmove', 'dragend', 'resize' ].forEach( ( type ) => post( { type } ) );
		expect( events.map( ( e ) => e.type ) ).toEqual( [ 'toolbar', 'inline', 'dragstart', 'dragmove', 'dragend', 'resize' ] );
		expect( EVENT_TYPES ).toContain( 'resize' );
	} );

	it( 'keeps configure / indicator / preview / dragging until ready, configure first', () => {
		const t = setup( null );
		t.bridge.setContent( '<p></p>', '' );
		t.bridge.configure( { labels: { a: 'A' } } );
		t.bridge.setDropIndicator( null, false );
		t.bridge.setResizePreview( null );
		t.bridge.setDragging( true );
		t.bridge.setSelection( 'a', [ 'a', 'b' ] );
		const calls = [];
		const rec = ( name ) => ( ...a ) => calls.push( [ name, ...a ] );
		t.frame.weeCanvas = {
			configure: rec( 'configure' ),
			setContent: rec( 'setContent' ),
			setSelection: rec( 'setSelection' ),
			setHover: rec( 'setHover' ),
			setDropIndicator: rec( 'setDropIndicator' ),
			setResizePreview: rec( 'setResizePreview' ),
			setDragging: rec( 'setDragging' ),
		};
		t.bridge.ready();
		expect( calls ).toEqual( [
			[ 'configure', { labels: { a: 'A' } } ],
			[ 'setContent', '<p></p>', '' ],
			[ 'setSelection', 'a', [ 'a', 'b' ] ],
			[ 'setDropIndicator', null, false ],
			[ 'setResizePreview', null ],
			[ 'setDragging', true ],
		] );
	} );

	it( 'immediate calls return defaults when the canvas is not ready or throws', () => {
		const empty = setup( null ).bridge;
		expect( empty.getRects() ).toEqual( [] );
		expect( empty.viewport() ).toBeNull();
		expect( empty.editText( 'x' ) ).toBe( false );
		const ready = setup( {
			getRects: () => [ { id: 'a', x: 1, y: 2, w: 3, h: 4 } ],
			viewport: () => ( { w: 10, h: 20 } ),
			editText: ( id ) => id === 'a',
			scrollBy: () => {
				throw new Error( 'no' );
			},
		} ).bridge;
		expect( ready.getRects() ).toEqual( [ { id: 'a', x: 1, y: 2, w: 3, h: 4 } ] );
		expect( ready.viewport() ).toEqual( { w: 10, h: 20 } );
		expect( ready.editText( 'a' ) ).toBe( true );
		expect( ready.editText( 'b' ) ).toBe( false );
		expect( ready.scrollBy( 5 ) ).toBeNull();
	} );
} );
