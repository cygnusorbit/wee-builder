import { startPointerDrag, markDragged, wasDragged } from './pointerDrag';

const pe = ( type, x, y, extra = {} ) => new MouseEvent( type, { bubbles: true, cancelable: true, clientX: x, clientY: y, ...extra } );

describe( 'startPointerDrag', () => {
	it( 'starts after the threshold, moves and ends', () => {
		const el = document.createElement( 'div' );
		document.body.appendChild( el );
		const calls = [];
		startPointerDrag( pe( 'pointerdown', 10, 10 ), {
			onStart: ( p ) => calls.push( [ 'start', p.x, p.y ] ),
			onMove: ( p ) => calls.push( [ 'move', p.x, p.y ] ),
			onEnd: ( p ) => calls.push( [ 'end', p.x, p.y ] ),
		} );
		document.dispatchEvent( pe( 'pointermove', 11, 11 ) );
		document.dispatchEvent( pe( 'pointermove', 20, 10 ) );
		document.dispatchEvent( pe( 'pointerup', 30, 12 ) );
		document.dispatchEvent( pe( 'pointermove', 40, 40 ) );
		expect( calls ).toEqual( [ [ 'start', 10, 10 ], [ 'move', 20, 10 ], [ 'end', 30, 12 ] ] );
		el.remove();
	} );

	it( 'a click without movement calls nothing; Escape cancels', () => {
		const calls = [];
		const h = { onStart: () => calls.push( 'start' ), onEnd: () => calls.push( 'end' ), onCancel: () => calls.push( 'cancel' ) };
		startPointerDrag( pe( 'pointerdown', 0, 0 ), h );
		document.dispatchEvent( pe( 'pointerup', 1, 1 ) );
		expect( calls ).toEqual( [] );
		startPointerDrag( pe( 'pointerdown', 0, 0 ), h );
		document.dispatchEvent( pe( 'pointermove', 30, 0 ) );
		document.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true, cancelable: true } ) );
		document.dispatchEvent( pe( 'pointerup', 30, 0 ) );
		expect( calls ).toEqual( [ 'start', 'cancel' ] );
	} );

	it( 'ignores secondary buttons', () => {
		expect( startPointerDrag( pe( 'pointerdown', 0, 0, { button: 2 } ), {} ) ).toBeNull();
	} );

	it( 'marks dragged elements so their click is skipped once', () => {
		const el = document.createElement( 'button' );
		markDragged( el );
		expect( wasDragged( el ) ).toBe( true );
		expect( wasDragged( el ) ).toBe( false );
	} );
} );
