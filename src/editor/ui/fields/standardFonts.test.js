import { STANDARD_FONTS } from './FontField';
import list from '../../../../assets/standard-fonts.json';

describe( 'standard fonts', () => {
	it( 'come from the one shared list', () => {
		expect( STANDARD_FONTS ).toBe( list );
		expect( STANDARD_FONTS ).toHaveLength( 20 );
		expect( STANDARD_FONTS ).toContain( 'Arial, Helvetica, sans-serif' );
	} );
} );
