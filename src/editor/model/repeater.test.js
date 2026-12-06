/**
 * Repeater values: tests/fixtures/model/repeater-cases.json is shared with
 * PHPUnit (tests/Model/RepeaterParityTest.php, Model\Sanitizer).
 */
import { sanitizeRepeater, sanitizeField, itemSchema, repeaterLimits, defaultItem, REPEATER_MAX } from './sanitizeField';

const fixture = require( '../../../tests/fixtures/model/repeater-cases.json' );

describe( 'repeater parity with PHP', () => {
	it( 'has cases', () => {
		expect( fixture.cases.length ).toBeGreaterThanOrEqual( 20 );
	} );

	it.each( fixture.cases.map( ( c ) => [ c.name, c ] ) )( '%s', ( name, c ) => {
		const field = fixture.fields[ c.field ];
		expect( sanitizeRepeater( field, c.input, field.default ?? null ) ).toEqual( c.expected );
		expect( sanitizeField( field, c.input, field.default ?? null ) ).toEqual( c.expected );
	} );
} );

describe( 'repeater helpers', () => {
	const field = fixture.fields.profiles;

	it( 'item schema drops nested repeaters and malformed fields', () => {
		expect( itemSchema( fixture.fields.nested ).map( ( f ) => f.key ) ).toEqual( [ 'title' ] );
		expect( itemSchema( {} ) ).toEqual( [] );
	} );

	it( 'limits', () => {
		expect( repeaterLimits( {} ) ).toEqual( { min: 0, max: REPEATER_MAX } );
		expect( repeaterLimits( { min: 9, max: 3 } ) ).toEqual( { min: 3, max: 3 } );
		expect( repeaterLimits( { min: -1, max: 1000 } ) ).toEqual( { min: 0, max: 100 } );
	} );

	it( 'default item', () => {
		expect( defaultItem( field ) ).toEqual( { network: 'a', url: '', label: '', size: 16, on: true, tint: '', icon: 'star', note: '' } );
	} );
} );
