/**
 * @jest-environment jsdom
 */
jest.mock( '@wordpress/components', () => require( '../../test-utils/wp-components' ), {
	virtual: true,
} );
jest.mock( '@wordpress/block-editor', () => require( '../../test-utils/wp-block-editor' ), {
	virtual: true,
} );
jest.mock( '../../state/useDevice', () => ( { useDevice: jest.fn( () => 'desktop' ) } ) );

import { useState } from '@wordpress/element';
import WeeInspector from '../WeeInspector';
import { useDevice } from '../../state/useDevice';
import { render, cleanup, click, type, blur, byLabel, byRole } from '../../test-utils/dom';

const tab = ( container, title ) =>
	byRole( container, 'tab' ).find( ( node ) => node.textContent === title );

// Keeps attributes in state so the stored value feeds back into the controls.
function Harness( { initial, groups, spy } ) {
	const [ attributes, setAttributes ] = useState( initial );
	return (
		<WeeInspector
			styleGroups={ groups }
			attributes={ attributes }
			setAttributes={ ( next ) => {
				spy( next );
				setAttributes( ( current ) => ( { ...current, ...next } ) );
			} }
		/>
	);
}

const lastWritten = ( spy ) => spy.mock.calls[ spy.mock.calls.length - 1 ][ 0 ].weeStyle;

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'length fields store pixels on every change', () => {
	it( 'text field: shows what was typed, stores 16px', () => {
		const spy = jest.fn();
		const { container } = render( <Harness initial={ {} } groups={ [ 'size' ] } spy={ spy } /> );
		click( tab( container, 'Style' ) );
		const width = byLabel( container, 'Width' );
		type( width, '16' );
		expect( lastWritten( spy ) ).toEqual( { desktop: { width: '16px' } } );
		expect( byLabel( container, 'Width' ).value ).toBe( '16' );
		blur( byLabel( container, 'Width' ) );
		expect( byLabel( container, 'Width' ).value ).toBe( '16px' );
	} );

	it( 'text field: units and keywords are stored as typed', () => {
		const spy = jest.fn();
		const { container } = render( <Harness initial={ {} } groups={ [ 'size' ] } spy={ spy } /> );
		click( tab( container, 'Style' ) );
		type( byLabel( container, 'Width' ), '50%' );
		expect( lastWritten( spy ) ).toEqual( { desktop: { width: '50%' } } );
	} );

	it( 'line height stays unitless', () => {
		const spy = jest.fn();
		const { container } = render( <Harness initial={ {} } groups={ [ 'typography' ] } spy={ spy } /> );
		click( tab( container, 'Style' ) );
		type( byLabel( container, 'Line height' ), '1.5' );
		expect( lastWritten( spy ) ).toEqual( { desktop: { lineHeight: '1.5' } } );
	} );

	it( 'spacing: typing 12 in a linked box stores 12px on all sides', () => {
		const spy = jest.fn();
		const { container } = render( <Harness initial={ {} } groups={ [ 'spacing' ] } spy={ spy } /> );
		click( tab( container, 'Style' ) );
		type( byLabel( container, 'Padding Top' ), '12' );
		expect( lastWritten( spy ) ).toEqual( {
			desktop: { padding: { top: '12px', right: '12px', bottom: '12px', left: '12px' } },
		} );
		expect( byLabel( container, 'Padding Right' ).value ).toBe( '12' );
	} );
} );

describe( 'linked sides do not leak across devices', () => {
	const initial = {
		weeStyle: {
			desktop: { padding: { top: '10px', right: '10px', bottom: '10px', left: '10px' } },
			tablet: { padding: { top: '8px' } },
		},
	};

	it( 'editing one side of a non-uniform box leaves the others alone', () => {
		const spy = jest.fn();
		const { container, rerender } = render(
			<Harness initial={ initial } groups={ [ 'spacing' ] } spy={ spy } />
		);
		click( tab( container, 'Style' ) );
		// Desktop box is uniform, so linked: the switch is on.
		expect( byLabel( container, 'Link sides' ).getAttribute( 'aria-checked' ) ).toBe( 'true' );

		useDevice.mockReturnValue( 'tablet' );
		rerender( <Harness initial={ initial } groups={ [ 'spacing' ] } spy={ spy } /> );
		const toggle = byLabel( container, 'Link sides' );
		expect( toggle.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		type( byLabel( container, 'Padding Left' ), '4px' );
		expect( lastWritten( spy ).tablet ).toEqual( { padding: { top: '8px', left: '4px' } } );
	} );

	it( 'linked state is not carried over when the device changes', () => {
		const spy = jest.fn();
		const attributes = { weeStyle: { tablet: { padding: { top: '8px' } } } };
		const { container, rerender } = render(
			<Harness initial={ attributes } groups={ [ 'spacing' ] } spy={ spy } />
		);
		click( tab( container, 'Style' ) );
		// Desktop has no padding: linked. Switch to tablet where sides differ.
		useDevice.mockReturnValue( 'tablet' );
		rerender( <Harness initial={ attributes } groups={ [ 'spacing' ] } spy={ spy } /> );
		type( byLabel( container, 'Padding Right' ), '2px' );
		const written = lastWritten( spy ).tablet.padding;
		expect( written ).toEqual( { top: '8px', right: '2px' } );
	} );

	it( 'turning Link sides on for different sides unifies them to the first value', () => {
		const spy = jest.fn();
		const attributes = { weeStyle: { desktop: { padding: { top: '8px', left: '2px' } } } };
		const { container } = render(
			<Harness initial={ attributes } groups={ [ 'spacing' ] } spy={ spy } />
		);
		click( tab( container, 'Style' ) );
		click( byLabel( container, 'Link sides' ) );
		expect( lastWritten( spy ).desktop.padding ).toEqual( {
			top: '8px',
			right: '8px',
			bottom: '8px',
			left: '8px',
		} );
	} );
} );
