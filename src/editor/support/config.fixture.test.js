/**
 * The element config exactly as the PHP editor page prints it
 * (tests/fixtures/editor/elements.json, checked against Admin\EditorConfig
 * by tests/Admin/EditorConfigTest.php) read through normalizeConfig: the
 * hierarchy rules and select options survive the trip.
 */
import { normalizeConfig } from './config';
import { canContain, ROOT } from '../model/hierarchy';

const elements = require( '../../../tests/fixtures/editor/elements.json' );
const hierarchy = require( '../../../tests/fixtures/model/hierarchy-cases.json' );

describe( 'PHP element config', () => {
	const config = normalizeConfig( { postId: 10, elements } );

	it( 'keeps every element in registration order', () => {
		expect( config.elements.map( ( e ) => e.type ) ).toEqual( elements.map( ( e ) => e.type ) );
		expect( Object.keys( hierarchy.elements ).sort() ).toEqual( Object.keys( config.elementMap ).sort() );
	} );

	it( 'keeps the hierarchy rules', () => {
		Object.entries( hierarchy.elements ).forEach( ( [ type, rules ] ) => {
			const el = config.elementMap[ type ];
			expect( [ type, el.allowedChildren, el.explicitParentOnly, el.childWrapper ] ).toEqual( [
				type,
				rules.allowedChildren,
				rules.explicitParentOnly,
				rules.childWrapper,
			] );
		} );
	} );

	it.each( hierarchy.cases.map( ( c ) => [ c.parent, c.child, c.allowed ] ) )(
		'%s -> %s is %s',
		( parent, child, allowed ) => {
			expect( canContain( config.elementMap, parent === 'root' ? ROOT : parent, child ) ).toBe( allowed );
		}
	);

	it( 'keeps select options in PHP order with string values', () => {
		const level = config.elementMap.heading.schema.find( ( f ) => f.key === 'level' );
		expect( level.options.map( ( o ) => o.value ) ).toEqual( [ '1', '2', '3', '4', '5', '6', 'span' ] );
		expect( level.options[ 0 ].label ).toBe( 'H1' );
		config.elements.forEach( ( el ) =>
			el.schema
				.filter( ( f ) => f.type === 'select' )
				.forEach( ( f ) => {
					expect( f.options.length ).toBeGreaterThan( 0 );
					f.options.forEach( ( o ) => expect( typeof o.value ).toBe( 'string' ) );
				} )
		);
	} );

	it( 'has defaults, style groups and no checkbox fields', () => {
		config.elements.forEach( ( el ) => {
			expect( typeof el.defaults ).toBe( 'object' );
			expect( Array.isArray( el.styleGroups ) ).toBe( true );
			el.schema.forEach( ( f ) => expect( f.type ).not.toBe( 'checkbox' ) );
		} );
	} );
} );
