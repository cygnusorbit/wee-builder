import { createElement } from '@wordpress/element';
import { renderPlain, click, pick } from '../../test-utils/editor-render';
import { ChooseField } from './ChooseField';

const FIELD = {
	key: 'display',
	label: 'Display',
	type: 'choose',
	options: [ { value: 'block', label: 'Block' }, { value: 'flex', label: 'Flex' } ],
	extra: [ { value: 'inline-block', label: 'Inline block' }, { value: 'inline-flex', label: 'Inline flex' } ],
};

describe( 'ChooseField overflow menu', () => {
	it( 'uses the custom dropdown, not a native select', () => {
		const r = renderPlain( createElement( ChooseField, { field: FIELD, value: '', onChange: () => {} } ) );
		expect( r.container.querySelector( 'select' ) ).toBeNull();
		const trigger = r.container.querySelector( '.wee-dd--bare' );
		expect( trigger.getAttribute( 'aria-label' ) ).toBe( 'Display — more' );
		expect( trigger.className ).not.toContain( 'wee-select' );
		r.unmount();
	} );

	it( 'lists the extra values and commits the chosen one', () => {
		const onChange = jest.fn();
		const r = renderPlain( createElement( ChooseField, { field: FIELD, value: '', onChange } ) );
		const trigger = r.container.querySelector( '.wee-dd--bare' );
		click( trigger );
		expect( Array.from( r.container.querySelectorAll( '[role=option]' ) ).map( ( o ) => o.textContent ) ).toEqual( [ '⋯', 'Inline block', 'Inline flex' ] );
		pick( trigger, 'inline-flex' );
		expect( onChange ).toHaveBeenCalledWith( 'inline-flex' );
		r.unmount();
	} );

	it( 'marks the more button active and can clear the extra value', () => {
		const onChange = jest.fn();
		const r = renderPlain( createElement( ChooseField, { field: FIELD, value: 'inline-block', onChange } ) );
		expect( r.container.querySelector( '.wee-choose__more' ).className ).toContain( 'is-active' );
		pick( r.container.querySelector( '.wee-dd--bare' ), '' );
		expect( onChange ).toHaveBeenCalledWith( '' );
		r.unmount();
	} );
} );
