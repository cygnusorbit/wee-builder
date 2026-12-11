import {
	isSafeUrl,
	splitOverlays,
	joinOverlays,
	imageLayer,
	colorLayer,
	gradientLayer,
	parseOverlay,
	overlayName,
	mergeOverlays,
	splitOverlayItems,
} from './overlays';

describe( 'overlays', () => {
	it( 'vets urls', () => {
		expect( isSafeUrl( 'https://a.test/x.png' ) ).toBe( true );
		expect( isSafeUrl( '/wp-content/x.png' ) ).toBe( true );
		expect( isSafeUrl( 'javascript:alert(1)' ) ).toBe( false );
		expect( isSafeUrl( 'https://a.test/x y.png' ) ).toBe( false );
		expect( isSafeUrl( '//' ) ).toBe( false );
	} );

	it( 'splits and joins on top-level commas only', () => {
		expect( splitOverlays( 'url(/a.png), linear-gradient(180deg, #000, #fff)' ) ).toEqual( [ 'url(/a.png)', 'linear-gradient(180deg, #000, #fff)' ] );
		expect( joinOverlays( [ 'a', '', 'b' ] ) ).toBe( 'a, b' );
	} );

	it( 'an empty image layer is `none`', () => {
		expect( imageLayer( '' ) ).toBe( 'none' );
		expect( imageLayer( '/a.png' ) ).toBe( 'url(/a.png)' );
		expect( parseOverlay( 'none' ) ).toEqual( { kind: 'image', url: '', css: 'none' } );
		expect( overlayName( 'none' ) ).toBe( 'Image' );
	} );

	it( 'round-trips gradients and colours', () => {
		const css = gradientLayer( { type: 'linear', angle: 90, start: '#000', end: '#fff' } );
		expect( css ).toBe( 'linear-gradient(90deg, #000, #fff)' );
		expect( parseOverlay( css ) ).toMatchObject( { kind: 'gradient', type: 'linear', angle: 90, start: '#000', end: '#fff', startPos: 0, endPos: 100 } );
		expect( parseOverlay( colorLayer( '#00000033' ) ) ).toMatchObject( { kind: 'color', color: '#00000033' } );
		expect( parseOverlay( 'radial-gradient(#000, #fff)' ) ).toMatchObject( { kind: 'gradient', type: 'radial' } );
	} );

	it( 'writes and reads stop positions, omitting the 0% / 100% defaults', () => {
		const css = gradientLayer( { type: 'linear', angle: 180, start: 'rgba(0, 0, 0, 0.5)', end: '#fff', startPos: 20, endPos: 80 } );
		expect( css ).toBe( 'linear-gradient(180deg, rgba(0, 0, 0, 0.5) 20%, #fff 80%)' );
		expect( parseOverlay( css ) ).toMatchObject( { kind: 'gradient', start: 'rgba(0, 0, 0, 0.5)', end: '#fff', startPos: 20, endPos: 80 } );
		expect( gradientLayer( { type: 'linear', angle: 180, start: '#000', end: '#fff', startPos: 0, endPos: 100 } ) ).toBe( 'linear-gradient(180deg, #000, #fff)' );
		expect( gradientLayer( { type: 'radial', start: '#000', end: '#fff', startPos: 10, endPos: 100 } ) ).toBe( 'radial-gradient(#000 10%, #fff)' );
	} );

	it( 'a colour overlay with different stop positions is a gradient, not a colour', () => {
		expect( parseOverlay( 'linear-gradient(#000 10%, #000)' ).kind ).toBe( 'gradient' );
	} );

	it( 'keeps three-stop gradients as raw', () => {
		expect( parseOverlay( 'linear-gradient(#000, #888, #fff)' ).kind ).toBe( 'raw' );
	} );

	it( 'merges and splits hidden overlays', () => {
		const items = mergeOverlays( [ 'a', 'c' ], [ { i: 1, v: 'b' } ] );
		expect( items ).toEqual( [
			{ layer: 'a', off: false },
			{ layer: 'b', off: true },
			{ layer: 'c', off: false },
		] );
		expect( splitOverlayItems( items ) ).toEqual( { value: 'a, c', hidden: [ { i: 1, v: 'b' } ] } );
		expect( mergeOverlays( [ 'a' ], undefined ) ).toEqual( [ { layer: 'a', off: false } ] );
	} );
} );
