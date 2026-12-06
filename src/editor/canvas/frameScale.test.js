/**
 * P5: the device frame is scaled to fit a narrow canvas area; points that
 * cross the iframe border are converted with the scale.
 */
import { fitScale, hostToFrame, frameToHost, deviceWidth, frameLayout, MIN_SCALE } from './frameScale';
import { frameStyle } from '../ui/Canvas';
import { DEFAULT_DEVICES } from '../support/config';

const DEVICES = [
	{ key: 'desktop', width: null, minWidth: 1025 },
	{ key: 'tablet', width: 768, minWidth: null },
	{ key: 'mobile', width: 375, minWidth: null },
];

describe( 'frame scale (pure)', () => {
	it( 'fitScale: 1 when it fits or is unknown, else available / needed (floored, min 0.25)', () => {
		expect( fitScale( 1200, 1025 ) ).toBe( 1 );
		expect( fitScale( 1025, 1025 ) ).toBe( 1 );
		expect( fitScale( 0, 1025 ) ).toBe( 1 );
		expect( fitScale( 800, 0 ) ).toBe( 1 );
		expect( fitScale( 820, 1025 ) ).toBe( 0.8 );
		expect( fitScale( 700, 1025 ) ).toBeCloseTo( 0.6829, 4 );
		expect( fitScale( 700, 1025 ) * 1025 ).toBeLessThanOrEqual( 700 );
		expect( fitScale( 100, 1025 ) ).toBe( MIN_SCALE );
	} );

	it( 'hostToFrame and frameToHost are inverse and account for the scale', () => {
		const rect = { left: 100, top: 50 };
		expect( hostToFrame( { x: 100, y: 50 }, rect, 0.5 ) ).toEqual( { x: 0, y: 0 } );
		expect( hostToFrame( { x: 300, y: 250 }, rect, 0.5 ) ).toEqual( { x: 400, y: 400 } );
		expect( frameToHost( { x: 400, y: 400 }, rect, 0.5 ) ).toEqual( { x: 300, y: 250 } );
		expect( hostToFrame( { x: 300, y: 250 }, rect, 1 ) ).toEqual( { x: 200, y: 200 } );
		// A missing scale means 1:1.
		expect( frameToHost( { x: 5, y: 7 }, rect, 0 ) ).toEqual( { x: 105, y: 57 } );
		for ( const s of [ 0.25, 0.5, 0.6829, 0.8, 1 ] ) {
			const p = { x: 123.5, y: 456.25 };
			const back = hostToFrame( frameToHost( p, rect, s ), rect, s );
			expect( back.x ).toBeCloseTo( p.x, 6 );
			expect( back.y ).toBeCloseTo( p.y, 6 );
		}
	} );

	it( 'deviceWidth: fixed width, else minWidth', () => {
		expect( deviceWidth( DEVICES, 'desktop' ) ).toBe( 1025 );
		expect( deviceWidth( DEVICES, 'tablet' ) ).toBe( 768 );
		expect( deviceWidth( DEVICES, 'tv' ) ).toBe( 0 );
	} );

	it( 'frameLayout keeps 1:1 when the device fits', () => {
		const base = frameStyle( DEVICES, 'desktop' );
		expect( frameLayout( base, 1025, { width: 1300, height: 700 } ) ).toEqual( { scale: 1, frame: base, iframe: null } );
		expect( frameLayout( base, 1025, { width: 0, height: 0 } ).scale ).toBe( 1 );
	} );

	it( 'frameLayout scales the desktop frame into a narrow canvas without sideways scroll', () => {
		const l = frameLayout( frameStyle( DEVICES, 'desktop' ), 1025, { width: 820, height: 600 } );
		expect( l.scale ).toBe( 0.8 );
		expect( parseFloat( l.frame.width ) ).toBeLessThanOrEqual( 820 );
		expect( l.frame.height ).toBe( '600px' );
		expect( l.frame.overflow ).toBe( 'hidden' );
		expect( l.iframe.width ).toBe( '1025px' );
		// Scaled back down, the iframe fills the visible height.
		expect( parseFloat( l.iframe.height ) * l.scale ).toBeGreaterThanOrEqual( 600 );
		expect( l.iframe.transform ).toBe( 'scale(0.8)' );
		expect( l.iframe.transformOrigin ).toBe( '0 0' );
	} );

	it( 'works with the default devices', () => {
		const need = deviceWidth( DEFAULT_DEVICES, 'desktop' );
		expect( need ).toBeGreaterThanOrEqual( 1024 );
		expect( frameLayout( frameStyle( DEFAULT_DEVICES, 'desktop' ), need, { width: 600, height: 500 } ).scale ).toBeLessThan( 1 );
	} );
} );
