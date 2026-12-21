import { isValidElement } from '@wordpress/element';
import { elementIcon, containerIcon } from './element-icons';
import { AVADA_ELEMENT_ICONS } from './avada-element-icons';

describe( 'avada element icons', () => {
	const types = Object.keys( AVADA_ELEMENT_ICONS );

	it( 'covers the 21 widgets that used the container fallback', () => {
		expect( types ).toHaveLength( 21 );
	} );

	it.each( types )( '%s resolves to its own svg, not the container fallback', ( type ) => {
		const icon = elementIcon( type );
		expect( isValidElement( icon ) ).toBe( true );
		expect( icon.type ).toBe( 'svg' );
		expect( icon ).toBe( AVADA_ELEMENT_ICONS[ type ] );
		expect( icon ).not.toBe( containerIcon );
	} );

	it( 'every icon has different artwork', () => {
		const sigs = types.map( ( t ) => AVADA_ELEMENT_ICONS[ t ].props.dangerouslySetInnerHTML.__html );
		expect( new Set( sigs ).size ).toBe( types.length );
	} );

	it( 'container still uses its own icon', () => {
		expect( elementIcon( 'container' ) ).toBe( containerIcon );
	} );
} );
