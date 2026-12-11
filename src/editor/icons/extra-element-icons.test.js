import { isValidElement } from '@wordpress/element';
import { elementIcon, containerIcon } from './element-icons';
import { EXTRA_ELEMENT_ICONS, CORE_ICON_OVERRIDES } from './extra-element-icons';

describe( 'extra element icons', () => {
	it( 'every extra icon is an svg and none is the container fallback', () => {
		Object.keys( { ...EXTRA_ELEMENT_ICONS, ...CORE_ICON_OVERRIDES } ).forEach( ( type ) => {
			const icon = elementIcon( type );
			expect( isValidElement( icon ) ).toBe( true );
			expect( icon.type ).toBe( 'svg' );
			expect( icon ).not.toBe( containerIcon );
		} );
	} );

	it( 'maps the Pro element types', () => {
		[ 'bp-members', 'mycred-balance', 'form', 'popup', 'slider', 'off-canvas', 'add-to-cart', 'edd-buy', 'post-title' ].forEach( ( type ) => {
			expect( elementIcon( type ) ).toBe( EXTRA_ELEMENT_ICONS[ type ] );
		} );
	} );
} );
