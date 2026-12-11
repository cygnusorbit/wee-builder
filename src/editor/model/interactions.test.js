/**
 * Interactions model: shared cases with PHP (tests/fixtures/model/interactions-cases.json).
 */
import { cleanInteractions, cleanInteraction, interactionLabel, MAX_INTERACTIONS } from './interactions';

const fixture = require( '../../../tests/fixtures/model/interactions-cases.json' );

describe( 'interactions model', () => {
	test.each( fixture.cases.map( ( c ) => [ c.name, c ] ) )( 'parity: %s', ( name, c ) => {
		expect( cleanInteractions( c.input ) ).toEqual( c.expected );
		expect( JSON.stringify( cleanInteractions( c.input ) ) ).toBe( JSON.stringify( c.expected ) );
	} );

	test( 'caps the list', () => {
		expect( cleanInteractions( Array( 20 ).fill( {} ) ) ).toHaveLength( MAX_INTERACTIONS );
	} );

	test( 'labels', () => {
		expect( interactionLabel( cleanInteraction( { trigger: 'view', effect: 'slide', type: 'out' } ) ) ).toBe( 'On scroll into view: Slide out' );
		expect( interactionLabel( cleanInteraction( { trigger: 'click', effect: 'custom' } ) ) ).toBe( 'On click: Custom' );
	} );
} );
