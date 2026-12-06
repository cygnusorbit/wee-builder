/**
 * P5: edge auto-scroll while dragging in the Navigator.
 */
import { edgeScrollStep, createAutoScroller, EDGE, MAX_STEP } from './autoScroll';

const BOX = { top: 100, bottom: 500 };

describe( 'edgeScrollStep (pure)', () => {
	it( 'is 0 away from the edges and for an empty box', () => {
		expect( edgeScrollStep( 300, BOX ) ).toBe( 0 );
		expect( edgeScrollStep( BOX.top + EDGE, BOX ) ).toBe( 0 );
		expect( edgeScrollStep( BOX.bottom - EDGE, BOX ) ).toBe( 0 );
		expect( edgeScrollStep( 300, { top: 0, bottom: 0 } ) ).toBe( 0 );
		expect( edgeScrollStep( NaN, BOX ) ).toBe( 0 );
		expect( edgeScrollStep( 300, null ) ).toBe( 0 );
	} );

	it( 'scrolls up near the top and down near the bottom, faster closer to the edge', () => {
		const a = edgeScrollStep( BOX.top + EDGE - 5, BOX );
		const b = edgeScrollStep( BOX.top + 2, BOX );
		expect( a ).toBeLessThan( 0 );
		expect( b ).toBeLessThan( a );
		expect( edgeScrollStep( BOX.bottom - 2, BOX ) ).toBeGreaterThan( edgeScrollStep( BOX.bottom - EDGE + 5, BOX ) );
		expect( edgeScrollStep( BOX.bottom - 2, BOX ) ).toBeGreaterThan( 0 );
	} );

	it( 'is capped at MAX_STEP, also past the edges', () => {
		expect( edgeScrollStep( BOX.top - 300, BOX ) ).toBe( -MAX_STEP );
		expect( edgeScrollStep( BOX.bottom + 300, BOX ) ).toBe( MAX_STEP );
		expect( edgeScrollStep( BOX.bottom + 300, BOX, { max: 5 } ) ).toBe( 5 );
	} );

	it( 'uses smaller edge zones in a small box so they never overlap', () => {
		const small = { top: 0, bottom: 60 };
		expect( edgeScrollStep( 30, small ) ).toBe( 0 );
		expect( edgeScrollStep( 5, small ) ).toBeLessThan( 0 );
		expect( edgeScrollStep( 55, small ) ).toBeGreaterThan( 0 );
	} );
} );

describe( 'createAutoScroller', () => {
	beforeEach( () => jest.useFakeTimers() );
	afterEach( () => jest.useRealTimers() );

	function scrollingBox( max ) {
		let top = 0;
		return {
			getBoundingClientRect: () => BOX,
			get scrollTop() {
				return top;
			},
			set scrollTop( v ) {
				top = Math.max( 0, Math.min( max, v ) );
			},
		};
	}

	it( 'scrolls every frame while the pointer stays at the edge, reports each scroll, stops at the end', () => {
		const el = scrollingBox( 100 );
		const seen = [];
		const s = createAutoScroller( { getElement: () => el, onScroll: ( p ) => seen.push( p.y ), win: {} } );
		s.update( { x: 10, y: BOX.bottom - 1 } );
		expect( s.isRunning() ).toBe( true );
		jest.advanceTimersByTime( 16 * 3 );
		expect( el.scrollTop ).toBeGreaterThan( 0 );
		expect( seen.length ).toBeGreaterThanOrEqual( 3 );
		jest.advanceTimersByTime( 16 * 50 );
		expect( el.scrollTop ).toBe( 100 );
		expect( s.isRunning() ).toBe( false );
	} );

	it( 'does nothing in the middle and stops when the pointer leaves the edge or the drag ends', () => {
		const el = scrollingBox( 1000 );
		const s = createAutoScroller( { getElement: () => el, win: {} } );
		s.update( { x: 0, y: 300 } );
		expect( s.isRunning() ).toBe( false );
		s.update( { x: 0, y: BOX.bottom } );
		jest.advanceTimersByTime( 16 );
		const at = el.scrollTop;
		expect( at ).toBeGreaterThan( 0 );
		s.update( { x: 0, y: 300 } );
		jest.advanceTimersByTime( 16 * 5 );
		expect( el.scrollTop ).toBe( at );
		s.update( { x: 0, y: BOX.top } );
		s.stop();
		jest.advanceTimersByTime( 16 * 5 );
		expect( el.scrollTop ).toBe( at );
	} );
} );
