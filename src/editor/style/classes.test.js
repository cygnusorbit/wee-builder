import { splitClasses, addClass, removeClass, renameClass, collectClasses, renameClassInTree, deleteClassInTree, cleanClass } from './classes';

const tree = () => ( {
	version: 1,
	root: [
		{ id: 'a', advanced: { cssClass: 'hero big' }, children: [ { id: 'b', advanced: { cssClass: 'big' } }, { id: 'c' } ] },
		{ id: 'd', advanced: { cssClass: 'big hero-2' } },
	],
} );

describe( 'classes', () => {
	test( 'split cleans, dedupes and keeps order', () => {
		expect( splitClasses( '  a  b<script> a  c_d-e ' ) ).toEqual( [ 'a', 'bscript', 'c_d-e' ] );
		expect( cleanClass( ' x y ' ) ).toBe( 'xy' );
	} );
	test( 'add / remove / rename', () => {
		expect( addClass( 'a b', 'b c' ) ).toBe( 'a b c' );
		expect( removeClass( 'a b c', 'b' ) ).toBe( 'a c' );
		expect( renameClass( 'a b', 'a', 'b' ) ).toBe( 'b' );
	} );
	test( 'the list is capped at 20 classes', () => {
		const many = Array.from( { length: 30 }, ( _, i ) => 'c' + i ).join( ' ' );
		expect( splitClasses( addClass( '', many ) ) ).toHaveLength( 20 );
	} );
	test( 'collect counts across the tree', () => {
		expect( collectClasses( tree() ) ).toEqual( [ { name: 'big', count: 3 }, { name: 'hero', count: 1 }, { name: 'hero-2', count: 1 } ] );
	} );
	test( 'rename and delete reach every node and keep identity when nothing changes', () => {
		const t = tree();
		const r = renameClassInTree( t, 'big', 'huge' );
		expect( collectClasses( r ).map( ( c ) => c.name ) ).toEqual( [ 'huge', 'hero', 'hero-2' ] );
		expect( r.root[ 0 ].children[ 0 ].advanced.cssClass ).toBe( 'huge' );
		expect( renameClassInTree( t, 'nope', 'x' ) ).toBe( t );
		expect( renameClassInTree( t, 'big', 'big' ) ).toBe( t );
		expect( renameClassInTree( t, 'big', '   ' ) ).toBe( t );
		const d = deleteClassInTree( t, 'big' );
		expect( collectClasses( d ).map( ( c ) => c.name ) ).toEqual( [ 'hero', 'hero-2' ] );
		expect( d.root[ 0 ].children[ 1 ] ).toBe( t.root[ 0 ].children[ 1 ] );
	} );
} );
