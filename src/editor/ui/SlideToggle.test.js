import { createElement, useState } from '@wordpress/element';
import { SlideToggle } from './SlideToggle';
import { renderPlain, click, key } from '../test-utils/editor-render';

function Harness( { onChange, disabled } ) {
	const [ on, setOn ] = useState( false );
	return createElement( SlideToggle, {
		label: 'Open in new tab',
		checked: on,
		disabled,
		onChange: ( v ) => {
			setOn( v );
			onChange( v );
		},
	} );
}

describe( 'SlideToggle', () => {
	it( 'is a switch button, never a checkbox', () => {
		const r = renderPlain( createElement( Harness, { onChange: () => {} } ) );
		const sw = r.container.querySelector( '[role="switch"]' );
		expect( sw.tagName ).toBe( 'BUTTON' );
		expect( sw.getAttribute( 'type' ) ).toBe( 'button' );
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		expect( r.container.querySelector( 'input' ) ).toBeNull();
		const labelId = sw.getAttribute( 'aria-labelledby' );
		expect( r.container.querySelector( '[id="' + labelId + '"]' ).textContent ).toBe( 'Open in new tab' );
		r.unmount();
	} );

	it( 'toggles on click', () => {
		const onChange = jest.fn();
		const r = renderPlain( createElement( Harness, { onChange } ) );
		const sw = r.container.querySelector( '[role="switch"]' );
		click( sw );
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'true' );
		click( sw );
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		expect( onChange.mock.calls ).toEqual( [ [ true ], [ false ] ] );
		r.unmount();
	} );

	it( 'toggles once per Space or Enter key press and cancels the native click', () => {
		const onChange = jest.fn();
		const r = renderPlain( createElement( Harness, { onChange } ) );
		const sw = r.container.querySelector( '[role="switch"]' );
		const down = key( sw, 'keydown', ' ' );
		expect( down.defaultPrevented ).toBe( true );
		const up = key( sw, 'keyup', ' ' );
		expect( up.defaultPrevented ).toBe( true );
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'true' );
		const enter = key( sw, 'keydown', 'Enter' );
		expect( enter.defaultPrevented ).toBe( true );
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		key( sw, 'keydown', 'a' );
		expect( onChange.mock.calls ).toEqual( [ [ true ], [ false ] ] );
		r.unmount();
	} );

	it( 'does nothing when disabled', () => {
		const onChange = jest.fn();
		const r = renderPlain( createElement( Harness, { onChange, disabled: true } ) );
		const sw = r.container.querySelector( '[role="switch"]' );
		key( sw, 'keydown', 'Enter' );
		expect( onChange ).not.toHaveBeenCalled();
		expect( sw.disabled ).toBe( true );
		r.unmount();
	} );
} );
