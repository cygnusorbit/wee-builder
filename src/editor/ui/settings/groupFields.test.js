// wee-patch-1434
import { groupFields } from './ContentTab';

describe( 'groupFields', () => {
	it( 'collects fields of one group where the first of them was', () => {
		const out = groupFields( [ { key: 'a' }, { key: 'b', group: 'G' }, { key: 'c' }, { key: 'd', group: 'G' } ] );
		expect( out.map( ( e ) => e.key || e.group ) ).toEqual( [ 'a', 'G', 'c' ] );
		expect( out[ 1 ].fields.map( ( f ) => f.key ) ).toEqual( [ 'b', 'd' ] );
	} );

	it( 'leaves an ungrouped list as it is', () => {
		const fields = [ { key: 'a' }, { key: 'b' } ];
		expect( groupFields( fields ) ).toEqual( fields );
	} );
} );
