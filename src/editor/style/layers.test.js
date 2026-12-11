import { splitTop, parseLayers, serializeLayers, mergeLayers, splitLayers } from './layers';

describe( 'layers', () => {
	test( 'splitTop respects parentheses', () => {
		expect( splitTop( '0 1px rgba(0,0,0,.2), 2px 2px #000', ',' ) ).toEqual( [ '0 1px rgba(0,0,0,.2)', '2px 2px #000' ] );
		expect( splitTop( 'blur(4px) rotate(3deg)', ' ' ) ).toEqual( [ 'blur(4px)', 'rotate(3deg)' ] );
	} );
	test( 'box shadow round trip with two layers', () => {
		const v = 'inset 0px 2px 4px 1px #fff, 4px 4px 0px 0px rgba(0,0,0,.25)';
		const l = parseLayers( 'boxShadow', v );
		expect( l ).toHaveLength( 2 );
		expect( l[ 0 ] ).toMatchObject( { inset: true, x: 0, y: 2, blur: 4, spread: 1, color: '#fff' } );
		expect( serializeLayers( 'boxShadow', l ) ).toBe( 'inset 0px 2px 4px 1px #fff, 4px 4px 0px 0px rgba(0,0,0,.25)' );
	} );
	test( 'text shadow', () => {
		const l = parseLayers( 'textShadow', '1px 2px 3px red' );
		expect( l[ 0 ] ).toMatchObject( { x: 1, y: 2, blur: 3, color: 'red' } );
		expect( serializeLayers( 'textShadow', l ) ).toBe( '1px 2px 3px red' );
	} );
	test( 'filter', () => {
		const l = parseLayers( 'filter', 'blur(4px) saturate(120%)' );
		expect( l ).toEqual( [ { fn: 'blur', value: 4 }, { fn: 'saturate', value: 120 } ] );
		expect( serializeLayers( 'filter', l ) ).toBe( 'blur(4px) saturate(120%)' );
	} );
	test( 'transform', () => {
		const l = parseLayers( 'transform', 'rotate(-3deg) translateY(4px) scale(1.05)' );
		expect( l.map( ( x ) => x.fn ) ).toEqual( [ 'rotate', 'translate', 'scale' ] );
		expect( serializeLayers( 'transform', l ) ).toBe( 'rotate(-3deg) translate(0px, 4px) scale(1.05, 1.05)' );
	} );
	test( 'transition', () => {
		const l = parseLayers( 'transition', 'transform 0.3s ease, opacity 200ms linear 50ms' );
		expect( l ).toEqual( [
			{ property: 'transform', duration: 300, easing: 'ease', delay: 0 },
			{ property: 'opacity', duration: 200, easing: 'linear', delay: 50 },
		] );
		expect( serializeLayers( 'transition', l ) ).toBe( 'transform 300ms ease 0ms, opacity 200ms linear 50ms' );
	} );
	test( 'unknown values are kept raw, never lost', () => {
		const v = 'drop-shadow(0 0 4px red)';
		const l = parseLayers( 'filter', v );
		expect( l[ 0 ] ).toEqual( { raw: v } );
		expect( serializeLayers( 'filter', l ) ).toBe( v );
	} );
	test( 'empty and none give no layers', () => {
		expect( parseLayers( 'boxShadow', '' ) ).toEqual( [] );
		expect( parseLayers( 'boxShadow', 'none' ) ).toEqual( [] );
		expect( serializeLayers( 'boxShadow', [] ) ).toBe( '' );
	} );
} );

describe( 'hidden layers', () => {
	const css = '0px 1px 2px 0px #111, 3px 3px 0px 0px #222';
	test( 'merge puts hidden layers back at their index and split reverses it', () => {
		const visible = parseLayers( 'boxShadow', css );
		const hidden = [ { i: 1, v: '9px 9px 0px 0px #333' } ];
		const items = mergeLayers( 'boxShadow', visible, hidden );
		expect( items.map( ( x ) => x.off ) ).toEqual( [ false, true, false ] );
		const back = splitLayers( 'boxShadow', items );
		expect( back.value ).toBe( serializeLayers( 'boxShadow', visible ) );
		expect( back.hidden ).toEqual( [ { i: 1, v: serializeLayers( 'boxShadow', parseLayers( 'boxShadow', '9px 9px 0px 0px #333' ) ) } ] );
	} );
	test( 'toggling a layer off removes it from the css value', () => {
		const items = mergeLayers( 'boxShadow', parseLayers( 'boxShadow', css ), [] ).map( ( x, i ) => ( i === 0 ? { ...x, off: true } : x ) );
		const r = splitLayers( 'boxShadow', items );
		expect( parseLayers( 'boxShadow', r.value ) ).toHaveLength( 1 );
		expect( r.hidden ).toHaveLength( 1 );
		expect( r.hidden[ 0 ].i ).toBe( 0 );
	} );
	test( 'bad hidden entries are ignored', () => {
		const items = mergeLayers( 'boxShadow', parseLayers( 'boxShadow', css ), [ null, { i: 'x', v: 'y' }, { i: 0 } ] );
		expect( items ).toHaveLength( 2 );
	} );
} );

describe( 'transform 3D axes', () => {
	test( 'translate3d, scale3d and per-axis rotation round trip', () => {
		const css = 'translate3d(0px, 4px, 10px) rotateX(10deg) rotateY(0deg) rotateZ(5deg) scale3d(1, 1, 1.2)';
		const l = parseLayers( 'transform', css );
		expect( l.map( ( x ) => x.fn ) ).toEqual( [ 'translate', 'rotate', 'scale' ] );
		expect( l[ 0 ] ).toMatchObject( { x: 0, y: 4, z: 10 } );
		expect( l[ 1 ] ).toMatchObject( { x: 10, y: 0, z: 5 } );
		expect( l[ 2 ] ).toMatchObject( { x: 1, y: 1, z: 1.2 } );
		expect( serializeLayers( 'transform', l ) ).toBe( css );
	} );

	test( 'a flat rotation keeps the legacy string', () => {
		const l = parseLayers( 'transform', 'rotate(30deg)' );
		expect( l[ 0 ] ).toMatchObject( { fn: 'rotate', x: 0, y: 0, z: 30 } );
		expect( serializeLayers( 'transform', l ) ).toBe( 'rotate(30deg)' );
	} );

	test( 'setting rotate X on a flat rotation switches to the three-axis form', () => {
		const l = [ { fn: 'rotate', x: 15, y: 0, z: 30 } ];
		expect( serializeLayers( 'transform', l ) ).toBe( 'rotateX(15deg) rotateY(0deg) rotateZ(30deg)' );
	} );

	test( 'two layers on the same axis stay two layers', () => {
		const l = parseLayers( 'transform', 'rotateX(10deg) rotateX(20deg)' );
		expect( l.length ).toBe( 2 );
	} );

	test( 'a bad rotate token stays raw', () => {
		expect( parseLayers( 'transform', 'rotateX(var(--a))' )[ 0 ] ).toEqual( { raw: 'rotateX(var(--a))' } );
	} );
} );

// wee-patch-194-tests
describe( 'transform summary (Elementor style)', () => {
	it( 'shows label and units', () => {
		const { LAYER_KINDS } = require( './layers' );
		expect( LAYER_KINDS.transform.summary( LAYER_KINDS.transform.blank() ) ).toBe( 'Move: 0px, 0px, 0px' );
		expect( LAYER_KINDS.transform.summary( { fn: 'rotate', x: 0, y: 0, z: 45 } ) ).toBe( 'Rotate: 0deg, 0deg, 45deg' );
		expect( LAYER_KINDS.transform.summary( { fn: 'scale', x: 2, y: 1, z: 1 } ) ).toBe( 'Scale: 2, 1, 1' );
		expect( LAYER_KINDS.transform.summary( { fn: 'skew', x: 5, y: 0 } ) ).toBe( 'Skew: 5deg, 0deg' );
	} );
} );
