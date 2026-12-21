import { createElement, useState } from '@wordpress/element';
import { Field } from './index';
import { renderPlain, click, change, pick, act } from '../../test-utils/editor-render';

function Harness( { initial, seen } ) {
	const [ v, setV ] = useState( initial );
	return createElement( Field, {
		field: { key: 'backgroundColor', label: 'Color', type: 'color' },
		value: v,
		onChange: ( n ) => {
			seen.push( n );
			setV( n );
		},
	} );
}

function setup( initial = '' ) {
	const seen = [];
	const r = renderPlain( createElement( Harness, { initial, seen } ) );
	const q = ( s ) => r.container.querySelector( s );
	return { ...r, seen, q, last: () => seen[ seen.length - 1 ] };
}

describe( 'colour picker popover', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'is closed until the swatch is clicked, and Escape closes it', () => {
		const f = setup( '#336699' );
		expect( f.q( '.wee-cp-pop' ) ).toBeNull();
		click( f.q( '.wee-color__swatch' ) );
		expect( f.q( '.wee-cp-pop' ) ).not.toBeNull();
		expect( f.q( '.wee-color__swatch' ).getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		act( () => {
			f.q( '.wee-cp-pop' ).dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true } ) );
		} );
		expect( f.q( '.wee-cp-pop' ) ).toBeNull();
		f.unmount();
	} );

	it( 'the opacity box writes an 8 digit hex (transparency) and 100 goes back to 6 digits', () => {
		const f = setup( '#336699' );
		click( f.q( '.wee-color__swatch' ) );
		change( f.q( '.wee-cp__percent input' ), '50' );
		expect( f.last() ).toBe( '#33669980' );
		change( f.q( '.wee-cp__percent input' ), '0' );
		expect( f.last() ).toBe( '#33669900' );
		change( f.q( '.wee-cp__percent input' ), '100' );
		expect( f.last() ).toBe( '#336699' );
		f.unmount();
	} );

	it( 'keeps the written format: rgb stays rgba, and the select converts the value', () => {
		const f = setup( 'rgb(51, 102, 153)' );
		click( f.q( '.wee-color__swatch' ) );
		change( f.q( '.wee-cp__percent input' ), '25' );
		expect( f.last() ).toBe( 'rgba(51, 102, 153, 0.25)' );
		pick( f.q( '.wee-cp__format' ), 'hex' );
		expect( f.last() ).toBe( '#33669940' );
		f.unmount();
	} );

	it( 'typing a colour in the picker value box applies it on Enter', () => {
		const f = setup( '#336699' );
		click( f.q( '.wee-color__swatch' ) );
		change( f.q( '.wee-cp__value' ), 'ff0000' );
		act( () => {
			f.q( '.wee-cp__value' ).dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Enter', bubbles: true } ) );
		} );
		expect( f.last() ).toBe( '#ff0000' );
		f.unmount();
	} );

	it( 'arrow keys move the opacity bar; transparent text shows 0%', () => {
		const f = setup( 'transparent' );
		click( f.q( '.wee-color__swatch' ) );
		expect( f.q( '.wee-cp__percent input' ).value ).toBe( '0' );
		act( () => {
			f.q( '.wee-cp__alpha' ).dispatchEvent( new KeyboardEvent( 'keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true } ) );
		} );
		expect( f.last() ).toBe( '#0000001a' );
		f.unmount();
	} );

	it( 'does not write a value just by opening the picker', () => {
		const f = setup( '' );
		click( f.q( '.wee-color__swatch' ) );
		expect( f.seen ).toEqual( [] );
		f.unmount();
	} );
} );

describe( 'ColorField shows a global colour by its name', () => {
	const { GlobalStylesProvider } = require( '../../globalStyles/context' );
	const { ColorField } = require( './ColorField' );
	const { createElement } = require( '@wordpress/element' );
	const { renderEditor, key } = require( '../../test-utils/editor-render' );
	const snapshot = { data: { colors: [ { slug: 'line', name: 'Line', value: '#cccccc' } ], showThemeColors: false } };
	const store = {
		getState: () => snapshot,
		subscribe: () => () => {},
	};

	it( 'shows the name, keeps the token as value, and Backspace clears it', () => {
		const onChange = jest.fn();
		const r = renderEditor(
			createElement( GlobalStylesProvider, { store, theme: { colors: [] }, canEdit: false, managed: {}, managedLabels: {} },
				createElement( ColorField, { field: { key: 'c', label: 'Color' }, value: 'var(--wee-color-line)', onChange } ) )
		);
		const input = r.container.querySelector( '.wee-color .wee-input' );
		expect( input.value ).toBe( 'Line' );
		expect( input.readOnly ).toBe( true );
		expect( input.title ).toBe( 'var(--wee-color-line)' );
		key( input, 'keydown', 'Backspace' );
		expect( onChange ).toHaveBeenCalledWith( '' );
		r.unmount();
	} );
} );
