import { createElement, useState } from '@wordpress/element';
import { Field } from './index';
import { renderPlain, click, change, pick } from '../../test-utils/editor-render';

const WIDTH = { key: 'borderWidth', label: 'Border width', type: 'sides', units: [ 'px', 'em', 'rem' ], min: 0 };
const RADIUS = { key: 'borderRadius', label: 'Border radius', type: 'sides', corners: true, units: [ 'px', '%', 'em', 'rem' ], min: 0 };

function Harness( { field, initial, seen } ) {
	const [ v, setV ] = useState( initial );
	return createElement( Field, {
		field,
		value: v,
		onChange: ( n ) => {
			seen.push( n );
			setV( n );
		},
	} );
}

function setup( field, initial ) {
	const seen = [];
	const r = renderPlain( createElement( Harness, { field, initial, seen } ) );
	const q = ( s ) => r.container.querySelector( s );
	return { ...r, seen, q, qa: ( s ) => r.container.querySelectorAll( s ), last: () => seen[ seen.length - 1 ] };
}

describe( 'sides field', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'one value sets every side; the unit select rewrites it', () => {
		const f = setup( WIDTH, '' );
		expect( f.q( '.wee-sides__grid' ) ).toBeNull();
		change( f.q( '.wee-sides__input' ), '3' );
		expect( f.last() ).toBe( '3px' );
		pick( f.q( '.wee-sides__unit' ), 'em' );
		expect( f.last() ).toBe( '3em' );
		change( f.q( '.wee-sides__input' ), '' );
		expect( f.last() ).toBe( '' );
		f.unmount();
	} );

	it( 'the adjust button opens four boxes that write shorthand', () => {
		const f = setup( WIDTH, '2px' );
		const toggle = f.q( '.wee-sides__toggle' );
		expect( toggle.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		click( toggle );
		expect( toggle.getAttribute( 'aria-checked' ) ).toBe( 'true' );
		const boxes = f.qa( '.wee-sides__grid input' );
		expect( boxes ).toHaveLength( 4 );
		change( boxes[ 0 ], '10' );
		expect( f.last() ).toBe( '10px 2px 2px' );
		change( f.qa( '.wee-sides__grid input' )[ 3 ], '7' );
		expect( f.last() ).toBe( '10px 2px 2px 7px' );
		f.unmount();
	} );

	it( 'opens by itself for a value with different sides; corners are named', () => {
		const f = setup( RADIUS, '1px 2px 3px 4px' );
		expect( f.q( '.wee-sides__toggle' ).getAttribute( 'aria-checked' ) ).toBe( 'true' );
		expect( Array.from( f.qa( '.wee-box__caption' ) ).map( ( n ) => n.textContent ) ).toEqual( [ 'Top left', 'Top right', 'Bottom left', 'Bottom right' ] );
		f.unmount();
	} );

	it( 'a value it cannot split is shown as text and kept', () => {
		const f = setup( RADIUS, 'var(--r)' );
		expect( f.q( '.wee-sides__raw' ).value ).toBe( 'var(--r)' );
		expect( f.seen ).toEqual( [] );
		f.unmount();
	} );
} );
