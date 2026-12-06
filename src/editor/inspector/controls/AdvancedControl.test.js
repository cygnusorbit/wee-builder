/**
 * @jest-environment jsdom
 */
jest.mock( '@wordpress/components', () => require( '../../test-utils/wp-components' ), {
	virtual: true,
} );

import AdvancedControl from './AdvancedControl';
import { render, cleanup, click, type, byLabel, byRole } from '../../test-utils/dom';

afterEach( cleanup );

describe( 'AdvancedControl', () => {
	it( 'renders three hide toggles', () => {
		const { container } = render(
			<AdvancedControl attributes={ {} } setAttributes={ jest.fn() } />
		);
		expect( byRole( container, 'switch' ) ).toHaveLength( 3 );
		expect( byLabel( container, 'Hide on desktop' ) ).not.toBeNull();
		expect( byLabel( container, 'Hide on tablet' ) ).not.toBeNull();
		expect( byLabel( container, 'Hide on mobile' ) ).not.toBeNull();
	} );

	it( 'switching Hide on mobile on writes hideOn [mobile]', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<AdvancedControl attributes={ { weeAdvanced: {} } } setAttributes={ setAttributes } />
		);
		click( byLabel( container, 'Hide on mobile' ) );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeAdvanced: { hideOn: [ 'mobile' ] },
		} );
	} );

	it( 'keeps desktop, tablet, mobile order without duplicates', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<AdvancedControl
				attributes={ { weeAdvanced: { hideOn: [ 'mobile', 'mobile' ], cssId: 'x' } } }
				setAttributes={ setAttributes }
			/>
		);
		click( byLabel( container, 'Hide on desktop' ) );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeAdvanced: { hideOn: [ 'desktop', 'mobile' ], cssId: 'x' },
		} );
	} );

	it( 'switching a toggle off removes it, and removes empty hideOn', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<AdvancedControl
				attributes={ { weeAdvanced: { hideOn: [ 'mobile' ] } } }
				setAttributes={ setAttributes }
			/>
		);
		expect( byLabel( container, 'Hide on mobile' ).getAttribute( 'aria-checked' ) ).toBe( 'true' );
		click( byLabel( container, 'Hide on mobile' ) );
		expect( setAttributes ).toHaveBeenCalledWith( { weeAdvanced: {} } );
	} );

	it( 'sanitises the CSS ID on change', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<AdvancedControl attributes={ {} } setAttributes={ setAttributes } />
		);
		type( byLabel( container, 'CSS ID' ), 'my id!' );
		expect( setAttributes ).toHaveBeenCalledWith( { weeAdvanced: { cssId: 'myid' } } );
	} );

	it( 'stores additional classes as typed', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<AdvancedControl attributes={ {} } setAttributes={ setAttributes } />
		);
		type( byLabel( container, 'Additional CSS classes' ), 'one  two' );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeAdvanced: { cssClass: 'one  two' },
		} );
	} );

	it( 'tolerates odd attribute values', () => {
		expect( () =>
			render( <AdvancedControl attributes={ { weeAdvanced: 'x' } } setAttributes={ jest.fn() } /> )
		).not.toThrow();
		expect( () =>
			render( <AdvancedControl attributes={ undefined } setAttributes={ jest.fn() } /> )
		).not.toThrow();
	} );
} );
