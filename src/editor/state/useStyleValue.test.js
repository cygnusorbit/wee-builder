/**
 * Tests for the style value logic and hook. React is not rendered: the hook is
 * called directly with light mocks of @wordpress/data and @wordpress/element.
 */
jest.mock(
	'@wordpress/data',
	() => ( { useSelect: ( mapSelect ) => mapSelect( ( name ) => global.__stores[ name ] ) } ),
	{ virtual: true }
);
// @wordpress/element is installed, so this is a normal (non-virtual) mock.
jest.mock( '@wordpress/element', () => ( {
	useCallback: ( fn ) => fn,
	useMemo: ( fn ) => fn(),
} ) );

import {
	readStyle,
	readInherited,
	writeStyle,
	useStyleValue,
} from './useStyleValue';

function setDevice( type ) {
	global.__stores = { 'core/editor': { getDeviceType: () => type } };
}

afterEach( () => {
	delete global.__stores;
} );

describe( 'useStyleValue hook', () => {
	it( 'set writes the current device only and leaves desktop untouched', () => {
		setDevice( 'Tablet' );
		const desktop = { color: 'red' };
		const attributes = { weeStyle: { desktop } };
		const setAttributes = jest.fn();
		const style = useStyleValue( attributes, setAttributes );
		style.set( 'padding', { top: '8px' } );
		expect( setAttributes ).toHaveBeenCalledTimes( 1 );
		const written = setAttributes.mock.calls[ 0 ][ 0 ].weeStyle;
		expect( written.tablet.padding ).toEqual( { top: '8px' } );
		expect( written.desktop ).toEqual( { color: 'red' } );
		expect( attributes.weeStyle ).toEqual( { desktop: { color: 'red' } } );
		expect( attributes.weeStyle.tablet ).toBeUndefined();
	} );

	it( 'get ignores other devices, inherited falls back to desktop', () => {
		setDevice( 'Tablet' );
		const style = useStyleValue(
			{ weeStyle: { desktop: { padding: '10px' } } },
			jest.fn()
		);
		expect( style.get( 'padding' ) ).toBeUndefined();
		expect( style.inherited( 'padding' ) ).toBe( '10px' );
	} );

	it( 'set with an empty string removes the key and the empty device', () => {
		setDevice( 'Desktop' );
		const setAttributes = jest.fn();
		const style = useStyleValue(
			{ weeStyle: { desktop: { color: 'red' }, tablet: { color: 'blue' } } },
			setAttributes
		);
		style.set( 'color', '' );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: { tablet: { color: 'blue' } },
		} );
	} );

	it( 'clear on a missing key does not error', () => {
		setDevice( 'Desktop' );
		const setAttributes = jest.fn();
		const style = useStyleValue( { weeStyle: {} }, setAttributes );
		expect( () => style.clear( 'color' ) ).not.toThrow();
		expect( setAttributes ).not.toHaveBeenCalled();
	} );

	it( 'treats a non-object weeStyle as empty', () => {
		setDevice( 'Desktop' );
		const setAttributes = jest.fn();
		const style = useStyleValue( { weeStyle: 'junk' }, setAttributes );
		expect( style.get( 'color' ) ).toBeUndefined();
		style.set( 'color', 'red' );
		expect( setAttributes ).toHaveBeenCalledWith( {
			weeStyle: { desktop: { color: 'red' } },
		} );
	} );

	it( 'rejects prototype keys without polluting Object.prototype', () => {
		setDevice( 'Desktop' );
		const setAttributes = jest.fn();
		const style = useStyleValue( { weeStyle: {} }, setAttributes );
		style.set( '__proto__', { polluted: true } );
		style.set( 'constructor', 'x' );
		style.set( 'prototype', 'x' );
		expect( setAttributes ).not.toHaveBeenCalled();
		expect( {}.polluted ).toBeUndefined();
		expect( Object.prototype.polluted ).toBeUndefined();
	} );
} );

describe( 'readStyle', () => {
	it( 'reads own values only', () => {
		const s = { mobile: { color: 'red' } };
		expect( readStyle( s, 'mobile', 'color' ) ).toBe( 'red' );
		expect( readStyle( s, 'tablet', 'color' ) ).toBeUndefined();
		expect( readStyle( s, 'mobile', 'toString' ) ).toBeUndefined();
		expect( readStyle( s, 'toString', 'color' ) ).toBeUndefined();
		expect( readStyle( s, 'phone', 'color' ) ).toBeUndefined();
		expect( readStyle( s, 'mobile', '__proto__' ) ).toBeUndefined();
	} );

	it( 'tolerates odd input', () => {
		[ null, undefined, 'x', 5, [], [ 1 ], { desktop: 'x' }, { desktop: [] } ].forEach(
			( v ) => expect( readStyle( v, 'desktop', 'color' ) ).toBeUndefined()
		);
	} );
} );

describe( 'readInherited', () => {
	const s = {
		desktop: { color: 'D', fontSize: '16px' },
		tablet: { color: 'T' },
		mobile: { color: 'M' },
	};

	it( 'cascades like max-width media queries', () => {
		expect( readInherited( s, 'desktop', 'color' ) ).toBe( 'D' );
		expect( readInherited( s, 'tablet', 'color' ) ).toBe( 'T' );
		expect( readInherited( s, 'mobile', 'color' ) ).toBe( 'M' );
		expect( readInherited( s, 'mobile', 'fontSize' ) ).toBe( '16px' );
		expect( readInherited( { desktop: { a: 1 }, tablet: { b: 2 } }, 'mobile', 'b' ) ).toBe( 2 );
	} );

	it( 'does not inherit upward (desktop ignores tablet)', () => {
		expect( readInherited( { tablet: { color: 'T' } }, 'desktop', 'color' ) ).toBeUndefined();
		expect( readInherited( { mobile: { color: 'M' } }, 'tablet', 'color' ) ).toBeUndefined();
	} );

	it( 'skips empty values and bad devices', () => {
		expect(
			readInherited( { desktop: { color: 'D' }, tablet: { color: '' } }, 'tablet', 'color' )
		).toBe( 'D' );
		expect( readInherited( s, 'phone', 'color' ) ).toBeUndefined();
	} );
} );

describe( 'writeStyle', () => {
	it( 'is immutable', () => {
		const input = { desktop: { color: 'red' } };
		const snapshot = JSON.stringify( input );
		const out = writeStyle( input, 'desktop', 'color', 'blue' );
		expect( out ).toEqual( { desktop: { color: 'blue' } } );
		expect( out ).not.toBe( input );
		expect( out.desktop ).not.toBe( input.desktop );
		expect( JSON.stringify( input ) ).toBe( snapshot );
	} );

	it( 'removes keys and emptied devices for empty values', () => {
		[ '', undefined, null ].forEach( ( empty ) => {
			expect(
				writeStyle( { desktop: { color: 'red' } }, 'desktop', 'color', empty )
			).toEqual( {} );
			expect(
				writeStyle(
					{ desktop: { color: 'red', width: '1px' } },
					'desktop',
					'color',
					empty
				)
			).toEqual( { desktop: { width: '1px' } } );
		} );
	} );

	it( 'returns null when there is nothing to do', () => {
		expect( writeStyle( {}, 'desktop', 'color', '' ) ).toBeNull();
		expect( writeStyle( null, 'mobile', 'color', undefined ) ).toBeNull();
	} );

	it( 'never writes unknown devices or unsafe props', () => {
		expect( writeStyle( {}, 'phone', 'color', 'red' ) ).toBeNull();
		expect( writeStyle( {}, 'toString', 'color', 'red' ) ).toBeNull();
		expect( writeStyle( {}, 'desktop', '__proto__', { x: 1 } ) ).toBeNull();
		expect( writeStyle( {}, 'desktop', 'constructor', 'x' ) ).toBeNull();
		expect( writeStyle( {}, 'desktop', '', 'x' ) ).toBeNull();
		expect( writeStyle( {}, 'desktop', 5, 'x' ) ).toBeNull();
		expect( {}.x ).toBeUndefined();
	} );

	it( 'drops non-plain-object entries and survives odd input', () => {
		expect(
			writeStyle( { desktop: 'junk', tablet: [ 1 ], mobile: { color: 'r' } }, 'desktop', 'color', 'red' )
		).toEqual( { desktop: { color: 'red' }, mobile: { color: 'r' } } );
		[ 'str', 5, null, [], undefined ].forEach( ( v ) =>
			expect( writeStyle( v, 'tablet', 'color', 'red' ) ).toEqual( {
				tablet: { color: 'red' },
			} )
		);
	} );

	it( 'does not pollute the prototype via an own __proto__ key', () => {
		const evil = JSON.parse( '{"__proto__":{"polluted":"yes"},"desktop":{"__proto__":{"polluted":"yes"}}}' );
		const out = writeStyle( evil, 'desktop', 'color', 'red' );
		expect( {}.polluted ).toBeUndefined();
		expect( out.polluted ).toBeUndefined();
		expect( out.desktop.polluted ).toBeUndefined();
		expect( out.desktop.color ).toBe( 'red' );
	} );
} );
