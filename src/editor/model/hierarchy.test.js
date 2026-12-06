/**
 * Hierarchy parity with PHP: the same fixture is checked by
 * tests/Model/HierarchyParityTest.php against Model\Tree.
 */
import { canContain, allowedList, subtreeAllowed, ROOT, MAX_DEPTH, MAX_NODES } from './hierarchy';

const fixture = require( '../../../tests/fixtures/model/hierarchy-cases.json' );

const elementMap = Object.fromEntries(
	Object.entries( fixture.elements ).map( ( [ type, rules ] ) => [ type, { type, ...rules } ] )
);

describe( 'hierarchy', () => {
	it( 'has the PHP limits', () => {
		expect( MAX_DEPTH ).toBe( 12 );
		expect( MAX_NODES ).toBe( 2000 );
	} );

	it( 'fixture has every parent x child pair', () => {
		expect( fixture.cases.length ).toBeGreaterThan( 100 );
	} );

	it.each( fixture.cases.map( ( c ) => [ c.parent, c.child, c.allowed ] ) )(
		'%s -> %s is %s',
		( parent, child, allowed ) => {
			expect( canContain( elementMap, parent === 'root' ? ROOT : parent, child ) ).toBe( allowed );
		}
	);

	it( 'allowedList', () => {
		expect( allowedList( elementMap, ROOT ) ).toEqual( [ 'container' ] );
		expect( allowedList( elementMap, 'heading' ) ).toBeNull();
		expect( allowedList( elementMap, 'nope' ) ).toBeNull();
		expect( allowedList( elementMap, 'constructor' ) ).toBeNull();
	} );

	it( 'subtreeAllowed checks every level', () => {
		const good = { type: 'container', children: [ { type: 'column', children: [ { type: 'heading' } ] } ] };
		const bad = { type: 'container', children: [ { type: 'column', children: [ { type: 'column' } ] } ] };
		const leafWithKids = { type: 'container', children: [ { type: 'column', children: [ { type: 'heading', children: [ { type: 'text' } ] } ] } ] };
		expect( subtreeAllowed( elementMap, ROOT, good ) ).toBe( true );
		expect( subtreeAllowed( elementMap, ROOT, bad ) ).toBe( false );
		expect( subtreeAllowed( elementMap, ROOT, leafWithKids ) ).toBe( false );
		expect( subtreeAllowed( elementMap, 'column', good ) ).toBe( true );
		expect( subtreeAllowed( elementMap, 'container', good ) ).toBe( false );
	} );
} );
