import { parseStroke } from './StrokeField';

describe( 'parseStroke', () => {
	it( 'reads width and colour', () => {
		expect( parseStroke( '2px #ff0000' ) ).toEqual( { width: '2px', color: '#ff0000' } );
		expect( parseStroke( '1px rgba(0, 0, 0, .5)' ) ).toEqual( { width: '1px', color: 'rgba(0, 0, 0, .5)' } );
	} );
	it( 'is empty without a stroke', () => {
		expect( parseStroke( '' ) ).toBeNull();
		expect( parseStroke( undefined ) ).toBeNull();
	} );
} );
