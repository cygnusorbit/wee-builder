import { createElement } from '@wordpress/element';
import { renderPlain, click, key, act } from '../../test-utils/editor-render';
import { Dropdown } from './Dropdown';

const OPTS = [ { value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' } ];

function setup( value = 'a' ) {
	const onChange = jest.fn();
	const r = renderPlain( createElement( Dropdown, { id: 'd', value, options: OPTS, onChange } ) );
	return { r, onChange, trigger: r.container.querySelector( '#d' ) };
}

describe( 'Dropdown', () => {
	it( 'shows the selected label and opens a listbox on click', () => {
		const { r, trigger } = setup( 'b' );
		expect( trigger.textContent ).toBe( 'Beta' );
		expect( r.container.querySelector( '[role=listbox]' ) ).toBeNull();
		click( trigger );
		expect( r.container.querySelectorAll( '[role=option]' ) ).toHaveLength( 3 );
		expect( r.container.querySelector( '[aria-selected=true]' ).textContent ).toBe( 'Beta' );
		r.unmount();
	} );

	it( 'commits a clicked option and closes', () => {
		const { r, trigger, onChange } = setup();
		click( trigger );
		click( r.container.querySelector( '[data-value=c]' ) );
		expect( onChange ).toHaveBeenCalledWith( 'c' );
		expect( r.container.querySelector( '[role=listbox]' ) ).toBeNull();
		r.unmount();
	} );

	it( 'supports the keyboard: arrows, Enter, Escape, Home/End', () => {
		const { r, trigger, onChange } = setup();
		key( trigger, 'keydown', 'ArrowDown' );
		expect( r.container.querySelector( '[role=listbox]' ) ).not.toBeNull();
		key( trigger, 'keydown', 'ArrowDown' );
		key( trigger, 'keydown', 'Enter' );
		expect( onChange ).toHaveBeenLastCalledWith( 'b' );
		key( trigger, 'keydown', 'ArrowDown' );
		key( trigger, 'keydown', 'End' );
		key( trigger, 'keydown', 'Enter' );
		expect( onChange ).toHaveBeenLastCalledWith( 'c' );
		key( trigger, 'keydown', 'ArrowDown' );
		key( trigger, 'keydown', 'Escape' );
		expect( r.container.querySelector( '[role=listbox]' ) ).toBeNull();
		r.unmount();
	} );

	it( 'does not fire onChange for the already selected value and closes on outside press', () => {
		const { r, trigger, onChange } = setup();
		click( trigger );
		click( r.container.querySelector( '[data-value=a]' ) );
		expect( onChange ).not.toHaveBeenCalled();
		click( trigger );
		act( () => {
			document.body.dispatchEvent( new MouseEvent( 'mousedown', { bubbles: true } ) );
		} );
		expect( r.container.querySelector( '[role=listbox]' ) ).toBeNull();
		r.unmount();
	} );

	it( 'renders group headings', () => {
		const r = renderPlain( createElement( Dropdown, { id: 'g', value: '', onChange: () => {}, options: [ { value: '', label: 'None' }, { value: 'x', label: 'X', group: 'Post' } ] } ) );
		click( r.container.querySelector( '#g' ) );
		expect( r.container.querySelector( '.wee-dd__group' ).textContent ).toBe( 'Post' );
		r.unmount();
	} );
} );
