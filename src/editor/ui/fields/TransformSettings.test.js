import { createElement } from '@wordpress/element';
import { TransformSettings } from './TransformSettings';
import { renderPlain, click, change, key } from '../../test-utils/editor-render';

function mount( own, onPatch ) {
	const r = renderPlain( createElement( TransformSettings, { own, onPatch } ) );
	return { q: ( s ) => r.container.querySelector( s ), all: ( s ) => r.container.querySelectorAll( s ) };
}

describe( 'TransformSettings', () => {
	it( 'opening writes nothing and shows the two groups', () => {
		const onPatch = jest.fn();
		const m = mount( {}, onPatch );
		click( m.q( '.wee-layers__settings' ) );
		expect( m.all( '.wee-tsettings__title' ).length ).toBe( 2 );
		expect( m.all( '.wee-tsettings input' ).length ).toBe( 6 );
		expect( onPatch ).not.toHaveBeenCalled();
	} );

	it( 'origin X keeps the other defaults', () => {
		const onPatch = jest.fn();
		const m = mount( {}, onPatch );
		click( m.q( '.wee-layers__settings' ) );
		change( m.all( '.wee-tsettings input' )[ 0 ], '20' );
		expect( onPatch ).toHaveBeenLastCalledWith( 'transformOrigin', '20% 50% 0px' );
	} );

	it( 'perspective and perspective origin', () => {
		const onPatch = jest.fn();
		const m = mount( { perspective: '800px', perspectiveOrigin: '10% 90%' }, onPatch );
		click( m.q( '.wee-layers__settings' ) );
		const inputs = m.all( '.wee-tsettings input' );
		expect( inputs[ 3 ].value ).toBe( '800' );
		expect( inputs[ 5 ].value ).toBe( '90' );
		change( inputs[ 3 ], '600' );
		expect( onPatch ).toHaveBeenLastCalledWith( 'perspective', '600px' );
		change( inputs[ 4 ], '25' );
		expect( onPatch ).toHaveBeenLastCalledWith( 'perspectiveOrigin', '25% 90%' );
	} );

	it( 'an origin it cannot parse becomes a text box, untouched until edited', () => {
		const onPatch = jest.fn();
		const m = mount( { transformOrigin: 'calc(10px + 5%) 0' }, onPatch );
		click( m.q( '.wee-layers__settings' ) );
		expect( m.q( '.wee-tsettings input[type=text]' ).value ).toBe( 'calc(10px + 5%) 0' );
		expect( onPatch ).not.toHaveBeenCalled();
	} );

	it( 'Escape closes', () => {
		const m = mount( {}, () => {} );
		click( m.q( '.wee-layers__settings' ) );
		key( m.q( '.wee-tsettings' ), 'keydown', 'Escape' );
		expect( m.q( '.wee-tsettings' ) ).toBeNull();
	} );
} );
