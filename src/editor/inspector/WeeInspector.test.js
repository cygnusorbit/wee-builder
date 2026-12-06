/**
 * @jest-environment jsdom
 */
jest.mock( '@wordpress/components', () => require( '../test-utils/wp-components' ), {
	virtual: true,
} );
jest.mock( '@wordpress/block-editor', () => require( '../test-utils/wp-block-editor' ), {
	virtual: true,
} );
jest.mock( '../state/useDevice', () => ( { useDevice: jest.fn( () => 'desktop' ) } ) );

import WeeInspector from './WeeInspector';
import { useDevice } from '../state/useDevice';
import { render, cleanup, click, type, blur, byLabel, byRole, texts } from '../test-utils/dom';

const tabTitles = ( container ) => texts( container, '[role="tab"]' );
const tab = ( container, title ) =>
	byRole( container, 'tab' ).find( ( node ) => node.textContent === title );

beforeEach( () => useDevice.mockReturnValue( 'desktop' ) );
afterEach( cleanup );

describe( 'WeeInspector', () => {
	it( 'renders the Content, Style and Advanced tabs', () => {
		const { container } = render(
			<WeeInspector styleGroups={ [] } attributes={ {} } setAttributes={ jest.fn() } />
		);
		expect( tabTitles( container ) ).toEqual( [ 'Content', 'Style', 'Advanced' ] );
	} );

	it( 'shows the content prop in the Content tab', () => {
		const { container } = render(
			<WeeInspector
				content={ <p>My content</p> }
				styleGroups={ [] }
				attributes={ {} }
				setAttributes={ jest.fn() }
			/>
		);
		expect( container.textContent ).toContain( 'My content' );
	} );

	it( 'shows only the listed style groups', () => {
		const { container } = render(
			<WeeInspector styleGroups={ [ 'spacing' ] } attributes={ {} } setAttributes={ jest.fn() } />
		);
		click( tab( container, 'Style' ) );
		const text = container.textContent;
		expect( text ).toContain( 'Padding' );
		expect( text ).toContain( 'Margin' );
		expect( text ).not.toContain( 'Typography' );
		expect( texts( container, 'h2' ) ).toEqual( [ 'Spacing' ] );
	} );

	it( 'ignores unknown and duplicate groups; empty list shows a note', () => {
		const { container } = render(
			<WeeInspector
				styleGroups={ [ 'nope', 'size', 'size' ] }
				attributes={ {} }
				setAttributes={ jest.fn() }
			/>
		);
		click( tab( container, 'Style' ) );
		expect( texts( container, 'h2' ) ).toEqual( [ 'Size' ] );

		const empty = render(
			<WeeInspector styleGroups={ [] } attributes={ {} } setAttributes={ jest.fn() } />
		);
		click( tab( empty.container, 'Style' ) );
		expect( empty.container.textContent ).toContain( 'No style options' );
	} );

	it( 'always has the Advanced tab with its controls', () => {
		const { container } = render(
			<WeeInspector styleGroups={ [] } attributes={ {} } setAttributes={ jest.fn() } />
		);
		click( tab( container, 'Advanced' ) );
		expect( byLabel( container, 'Hide on mobile' ) ).not.toBeNull();
		expect( byLabel( container, 'CSS ID' ) ).not.toBeNull();
	} );

	it( 'shows the device being edited', () => {
		useDevice.mockReturnValue( 'tablet' );
		const { container } = render(
			<WeeInspector styleGroups={ [ 'size' ] } attributes={ {} } setAttributes={ jest.fn() } />
		);
		click( tab( container, 'Style' ) );
		expect( container.querySelector( '.wee-inspector-device' ).textContent ).toContain( 'Tablet' );
	} );

	it( 'edits the current device and shows inherited values as placeholders', () => {
		useDevice.mockReturnValue( 'tablet' );
		const setAttributes = jest.fn();
		const attributes = { weeStyle: { desktop: { width: '640px' } } };
		const { container } = render(
			<WeeInspector styleGroups={ [ 'size' ] } attributes={ attributes } setAttributes={ setAttributes } />
		);
		click( tab( container, 'Style' ) );
		const width = byLabel( container, 'Width' );
		expect( width.value ).toBe( '' );
		expect( width.placeholder ).toBe( '640px' );
		expect( byLabel( container, 'Reset Width' ) ).toBeNull();

		type( width, '320px' );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: { desktop: { width: '640px' }, tablet: { width: '320px' } },
		} );
	} );

	it( 'Reset clears only the current device value', () => {
		useDevice.mockReturnValue( 'tablet' );
		const setAttributes = jest.fn();
		const attributes = {
			weeStyle: { desktop: { width: '640px' }, tablet: { width: '320px' } },
		};
		const { container } = render(
			<WeeInspector styleGroups={ [ 'size' ] } attributes={ attributes } setAttributes={ setAttributes } />
		);
		click( tab( container, 'Style' ) );
		click( byLabel( container, 'Reset Width' ) );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: { desktop: { width: '640px' } },
		} );
	} );

	it( 'bare numbers become pixels on blur', () => {
		const setAttributes = jest.fn();
		const attributes = { weeStyle: { desktop: { width: '16' } } };
		const { container } = render(
			<WeeInspector styleGroups={ [ 'size' ] } attributes={ attributes } setAttributes={ setAttributes } />
		);
		click( tab( container, 'Style' ) );
		blur( byLabel( container, 'Width' ) );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: { desktop: { width: '16px' } },
		} );
	} );

	it( 'linked spacing writes all four sides', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<WeeInspector styleGroups={ [ 'spacing' ] } attributes={ {} } setAttributes={ setAttributes } />
		);
		click( tab( container, 'Style' ) );
		type( byLabel( container, 'Padding Top' ), '8px' );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: {
				desktop: { padding: { top: '8px', right: '8px', bottom: '8px', left: '8px' } },
			},
		} );
	} );

	it( 'unlinked spacing writes one side only', () => {
		const setAttributes = jest.fn();
		const { container } = render(
			<WeeInspector styleGroups={ [ 'spacing' ] } attributes={ {} } setAttributes={ setAttributes } />
		);
		click( tab( container, 'Style' ) );
		click( byRole( container, 'switch' )[ 0 ] );
		type( byLabel( container, 'Padding Left' ), '4px' );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: { desktop: { padding: { left: '4px' } } },
		} );
	} );
} );
