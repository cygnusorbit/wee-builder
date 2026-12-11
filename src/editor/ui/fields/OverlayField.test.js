import { createElement, useState } from '@wordpress/element';
import { OverlayField } from './OverlayField';
import { renderPlain, click, change, key, pick, act } from '../../test-utils/editor-render';

function Live( { value, onChange, extra } ) {
	const [ v, setV ] = useState( value );
	const [ h, setH ] = useState( extra.hidden );
	return createElement( OverlayField, {
		field: { key: 'backgroundImage', label: 'Overlay', type: 'overlay' },
		...extra,
		value: v,
		hidden: h,
		onChange: ( nv, nh ) => {
			setV( nv );
			setH( nh );
			onChange( nv, nh );
		},
	} );
}

function mount( value, onChange, extra = {} ) {
	const r = renderPlain( createElement( Live, { value, onChange, extra } ) );
	return { q: ( s ) => r.container.querySelector( s ), all: ( s ) => r.container.querySelectorAll( s ) };
}
const type = change;
const tab = ( m, name ) => [ ...m.all( '.wee-overlay__tab' ) ].find( ( t ) => t.textContent === name );

describe( 'OverlayField', () => {
	it( 'lists the overlays and shows names', () => {
		const m = mount( 'url(/a/hero.png), linear-gradient(#111, #111)', () => {} );
		const names = [ ...m.all( '.wee-overlay__name' ) ].map( ( n ) => n.textContent );
		expect( names ).toEqual( [ 'hero.png', '#111' ] );
	} );

	it( '+ adds an empty image overlay at once and opens it on the Image tab', () => {
		const onChange = jest.fn();
		const m = mount( '', onChange );
		click( m.q( '.wee-overlay__add' ) );
		expect( onChange ).toHaveBeenLastCalledWith( 'none', [] );
		expect( m.q( '.wee-overlay__pop' ) ).not.toBeNull();
		expect( tab( m, 'Image' ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
	} );

	it( 'the header keeps the label and the + on one row', () => {
		const m = mount( '', () => {} );
		expect( m.q( '.wee-overlay__head .wee-overlay__add' ) ).not.toBeNull();
	} );

	it( 'adds an image overlay from a vetted URL and rejects an unsafe one', () => {
		const onChange = jest.fn();
		const m = mount( 'none', onChange );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		click( m.q( '.wee-overlay__urlbtn' ) );
		type( m.q( '#wee-overlay-url' ), 'javascript:alert(1)' );
		expect( onChange ).not.toHaveBeenCalled();
		expect( m.q( '#wee-overlay-url' ).getAttribute( 'aria-invalid' ) ).toBe( 'true' );
		type( m.q( '#wee-overlay-url' ), '/uploads/a.jpg' );
		expect( onChange ).toHaveBeenLastCalledWith( 'url(/uploads/a.jpg)', [] );
	} );

	it( 'choosing the Gradient / Color / Image tab converts the overlay', () => {
		const onChange = jest.fn();
		const m = mount( 'none', onChange );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		click( tab( m, 'Gradient' ) );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(180deg, rgb(0,0,0), rgb(255,255,255))', [] );
		const c = jest.fn();
		const m2 = mount( 'none', c );
		click( m2.all( '.wee-overlay__item' )[ 0 ] );
		click( tab( m2, 'Color' ) );
		expect( c ).toHaveBeenLastCalledWith( 'linear-gradient(#00000033, #00000033)', [] );
	} );

	it( 'removes, duplicates and hides an overlay', () => {
		const onChange = jest.fn();
		const m = mount( 'url(/a.png), linear-gradient(#111, #111)', onChange );
		click( m.all( '.wee-overlay__remove' )[ 0 ] );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(#111, #111)', [] );
		click( m.all( '.wee-overlay__dup' )[ 0 ] );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(#111, #111), linear-gradient(#111, #111)', [] );
		click( m.all( '.wee-overlay__eye' )[ 0 ] );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(#111, #111)', [ { i: 0, v: 'linear-gradient(#111, #111)' } ] );
	} );

	it( 'shows hidden overlays and can show them again', () => {
		const onChange = jest.fn();
		const m = mount( 'linear-gradient(#111, #111)', onChange, { hidden: [ { i: 0, v: 'url(/a.png)' } ] } );
		expect( m.all( '.wee-overlay__row' ).length ).toBe( 2 );
		expect( m.all( '.wee-overlay__row' )[ 0 ].classList.contains( 'is-off' ) ).toBe( true );
		click( m.all( '.wee-overlay__eye' )[ 0 ] );
		expect( onChange ).toHaveBeenLastCalledWith( 'url(/a.png), linear-gradient(#111, #111)', [] );
	} );

	it( 'edits a gradient angle, stop and type', () => {
		const onChange = jest.fn();
		const m = mount( 'linear-gradient(90deg, #000000, #ffffff)', onChange );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		type( m.q( '#wee-overlay-gangle' ), '45' );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(45deg, #000000, #ffffff)', [] );
		type( m.q( '#wee-overlay-stop' ), '30' );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(45deg, #000000 30%, #ffffff)', [] );
		pick( m.q( '#wee-overlay-gtype' ), 'radial' );
		expect( onChange ).toHaveBeenLastCalledWith( 'radial-gradient(#000000 30%, #ffffff)', [] );
	} );

	it( 'Flip swaps the colours and mirrors the stops', () => {
		const onChange = jest.fn();
		const m = mount( 'linear-gradient(90deg, #111111 20%, #eeeeee)', onChange );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		click( m.q( '.wee-overlay__flipbtn' ) );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(90deg, #eeeeee, #111111 80%)', [] );
	} );

	it( 'pins nudge with the arrow keys', () => {
		const onChange = jest.fn();
		const m = mount( 'linear-gradient(90deg, #000000, #ffffff)', onChange );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		key( m.all( '.wee-overlay__pin' )[ 0 ], 'keydown', 'ArrowRight' );
		expect( onChange ).toHaveBeenLastCalledWith( 'linear-gradient(90deg, #000000 1%, #ffffff)', [] );
	} );

	it( 'Image tab writes position / repeat / size / attachment through onPatch', () => {
		const onPatch = jest.fn();
		const m = mount( 'url(/a.png)', () => {}, { own: {}, onPatch } );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		pick( m.q( '#wee-overlay-pos' ), 'top left' );
		expect( onPatch ).toHaveBeenLastCalledWith( 'backgroundPosition', 'top left' );
		click( m.q( '[aria-label="No-repeat"]' ) );
		expect( onPatch ).toHaveBeenLastCalledWith( 'backgroundRepeat', 'no-repeat' );
		click( m.q( '[aria-label="Cover"]' ) );
		expect( onPatch ).toHaveBeenLastCalledWith( 'backgroundSize', 'cover' );
		click( m.q( '[aria-label="Fixed"]' ) );
		expect( onPatch ).toHaveBeenLastCalledWith( 'backgroundAttachment', 'fixed' );
	} );

	it( 'Escape closes the popover', () => {
		const m = mount( 'none', () => {} );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		key( m.q( '.wee-overlay__pop' ), 'keydown', 'Escape' );
		expect( m.q( '.wee-overlay__pop' ) ).toBeNull();
	} );
	// wee-patch-191-tests
	it( 'pressing the overlay bar does not count as an outside click, so a second click closes it', () => {
		const m = mount( 'none', () => {} );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		act( () => {
			m.q( '.wee-overlay__item' ).dispatchEvent( new Event( 'pointerdown', { bubbles: true } ) );
		} );
		expect( m.q( '.wee-overlay__pop' ) ).not.toBeNull();
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		expect( m.q( '.wee-overlay__pop' ) ).toBeNull();
	} );

	it( 'Position > Custom shows X / Y fields and writes "x y"', () => {
		const onPatch = jest.fn();
		const m = mount( 'url(/a.png)', () => {}, { own: {}, onPatch } );
		click( m.all( '.wee-overlay__item' )[ 0 ] );
		pick( m.q( '#wee-overlay-pos' ), 'custom' );
		expect( m.all( '.wee-overlay__axis' ) ).toHaveLength( 2 );
		type( m.all( '.wee-overlay__axis input' )[ 1 ], '20' );
		expect( onPatch ).toHaveBeenLastCalledWith( 'backgroundPosition', 'center 20px' );
		type( m.all( '.wee-overlay__axis input' )[ 0 ], '10' );
		expect( onPatch ).toHaveBeenLastCalledWith( 'backgroundPosition', '10px' );
	} );
} );
