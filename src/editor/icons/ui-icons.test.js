import { isValidElement } from '@wordpress/element';
import { UI_ICONS, uiIcon } from './ui-icons';

const REQUIRED = [ 'undo', 'redo', 'desktop', 'tablet', 'mobile', 'eye', 'trash', 'copy', 'layers', 'chevron', 'plus', 'close', 'drag' ];

describe( 'ui icons', () => {
	it.each( REQUIRED )( '%s is a decorative 24x24 svg', ( name ) => {
		const icon = uiIcon( name );
		expect( isValidElement( icon ) ).toBe( true );
		expect( icon.type ).toBe( 'svg' );
		expect( icon.props.viewBox ).toBe( '0 0 24 24' );
		expect( icon.props[ 'aria-hidden' ] ).toBe( true );
	} );

	it( 'icons differ and unknown names give null', () => {
		const sigs = Object.values( UI_ICONS ).map( ( i ) => JSON.stringify( i.props.children ) );
		expect( new Set( sigs ).size ).toBe( sigs.length );
		expect( uiIcon( 'nope' ) ).toBeNull();
		expect( uiIcon( 'constructor' ) ).toBeNull();
	} );
} );
