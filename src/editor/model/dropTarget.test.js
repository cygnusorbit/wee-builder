import { dropTarget, axisOf } from './dropTarget';
import { normalizeConfig } from '../support/config';
import { rawConfig, sampleTree } from '../test-utils/editor-config';

const { elementMap } = normalizeConfig( rawConfig() );

// container c01 > column c02 (heading c03, text c04) | column c05 (empty)
const RECTS = [
	{ id: 'n_00000c01', x: 0, y: 0, w: 1000, h: 300 },
	{ id: 'n_00000c02', x: 0, y: 0, w: 500, h: 300 },
	{ id: 'n_00000c03', x: 10, y: 10, w: 480, h: 50 },
	{ id: 'n_00000c04', x: 10, y: 70, w: 480, h: 50 },
	{ id: 'n_00000c05', x: 500, y: 0, w: 500, h: 300 },
];
const NEW = ( type ) => ( { types: [ type ], isNew: true } );
const at = ( x, y, dragged, options ) => dropTarget( sampleTree(), RECTS, { x, y }, dragged, elementMap, options );

describe( 'dropTarget', () => {
	it( 'before an element (upper half) with a line on its top edge', () => {
		expect( at( 100, 20, NEW( 'heading' ) ) ).toEqual( {
			parentId: 'n_00000c02', index: 0,
			indicator: { kind: 'line', orientation: 'horizontal', x: 10, y: 10, length: 480 },
		} );
	} );

	it( 'between two siblings the line sits in the middle of the gap', () => {
		expect( at( 100, 50, NEW( 'heading' ) ) ).toEqual( {
			parentId: 'n_00000c02', index: 1,
			indicator: { kind: 'line', orientation: 'horizontal', x: 10, y: 65, length: 480 },
		} );
	} );

	it( 'after the last element', () => {
		expect( at( 100, 110, NEW( 'text' ) ) ).toMatchObject( { parentId: 'n_00000c02', index: 2, indicator: { y: 120 } } );
		expect( at( 250, 250, NEW( 'text' ) ) ).toMatchObject( { parentId: 'n_00000c02', index: 2 } );
	} );

	it( 'an empty column is highlighted', () => {
		expect( at( 700, 100, NEW( 'image' ) ) ).toEqual( {
			parentId: 'n_00000c05', index: 0,
			indicator: { kind: 'inside', id: 'n_00000c05', x: 500, y: 0, w: 500, h: 300 },
		} );
	} );

	it( 'a column dragged over an element lands between columns (vertical line)', () => {
		const dragged = { types: [ 'column' ], ids: [ 'n_00000c05' ] };
		expect( at( 100, 20, dragged ) ).toEqual( {
			parentId: 'n_00000c01', index: 0,
			indicator: { kind: 'line', orientation: 'vertical', x: 0, y: 0, length: 300 },
		} );
		expect( at( 400, 20, dragged ) ).toMatchObject( { parentId: 'n_00000c01', index: 1, indicator: { orientation: 'vertical', x: 500 } } );
	} );

	it( 'a container dragged over an element nests inside the column', () => {
		expect( at( 100, 50, NEW( 'container' ) ) ).toMatchObject( { parentId: 'n_00000c02', index: 1 } );
	} );

	it( 'outside every node: containers go to the root, new elements are wrapped, moved elements are refused', () => {
		expect( at( 100, 500, NEW( 'container' ) ) ).toEqual( {
			parentId: null, index: 1,
			indicator: { kind: 'line', orientation: 'horizontal', x: 0, y: 300, length: 1000 },
		} );
		expect( at( 100, 500, NEW( 'heading' ) ) ).toMatchObject( { parentId: null, index: 1, wrap: true } );
		expect( at( 100, 500, { types: [ 'heading' ], ids: [ 'n_00000c03' ] } ) ).toBeNull();
	} );

	it( 'the dragged subtree is never a target', () => {
		const dragged = { types: [ 'container' ], ids: [ 'n_00000c01' ] };
		expect( at( 100, 20, dragged ) ).toMatchObject( { parentId: null, index: 0 } );
		expect( at( 100, 250, dragged ) ).toMatchObject( { parentId: null, index: 1 } );
		// Over itself: its own position (a no-op the reducer refuses).
		expect( at( 100, 20, { types: [ 'heading' ], ids: [ 'n_00000c03' ] } ) ).toMatchObject( { parentId: 'n_00000c02', index: 0 } );
	} );

	it( 'several same-parent siblings move together when every type fits', () => {
		const dragged = { types: [ 'heading', 'text' ], ids: [ 'n_00000c03', 'n_00000c04' ] };
		expect( at( 700, 100, dragged ) ).toMatchObject( { parentId: 'n_00000c05', index: 0 } );
		expect( at( 700, 100, { types: [ 'heading', 'column' ], ids: [] } ) ).toBeNull();
	} );

	it( 'the Navigator forces the vertical axis', () => {
		const dragged = { types: [ 'column' ], ids: [ 'n_00000c05' ] };
		expect( at( 100, 20, dragged, { axis: 'y' } ) ).toMatchObject( { parentId: 'n_00000c01', index: 0, indicator: { orientation: 'horizontal' } } );
	} );

	it( 'refuses unknown types and empty drags', () => {
		expect( at( 100, 20, NEW( 'nope' ) ) ).toBeNull();
		expect( at( 100, 20, { types: [] } ) ).toBeNull();
		expect( dropTarget( sampleTree(), RECTS, null, NEW( 'heading' ), elementMap ) ).toBeNull();
	} );

	it( 'layout presets (rootOnly) only land between top-level containers', () => {
		const preset = { types: [ 'container' ], isNew: true, rootOnly: true };
		expect( at( 100, 20, preset ) ).toMatchObject( { parentId: null, index: 0 } );
		expect( at( 100, 250, preset ) ).toMatchObject( { parentId: null, index: 1 } );
	} );

	it( 'an empty page takes a container at index 0', () => {
		expect( dropTarget( { version: 1, root: [] }, [], { x: 5, y: 5 }, NEW( 'container' ), elementMap ) ).toEqual( { parentId: null, index: 0, indicator: null } );
		expect( dropTarget( { version: 1, root: [] }, [], { x: 5, y: 5 }, NEW( 'text' ), elementMap ) ).toMatchObject( { parentId: null, index: 0, wrap: true } );
	} );

	it( 'axisOf: side by side is x, stacked is y', () => {
		expect( axisOf( [ RECTS[ 1 ], RECTS[ 4 ] ] ) ).toBe( 'x' );
		expect( axisOf( [ RECTS[ 2 ], RECTS[ 3 ] ] ) ).toBe( 'y' );
		expect( axisOf( [ { x: 0, y: 0, w: 500, h: 10 } ], { x: 0, y: 0, w: 1000, h: 10 }, 'container' ) ).toBe( 'x' );
		expect( axisOf( [ { x: 0, y: 0, w: 1000, h: 10 } ], { x: 0, y: 0, w: 1000, h: 10 }, 'container' ) ).toBe( 'y' );
	} );
} );
