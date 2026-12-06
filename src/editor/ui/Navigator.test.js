import { createElement } from '@wordpress/element';
import { Navigator } from './Navigator';
import { setDevice } from '../store/actions';
import { findNode } from '../model/tree';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, click, byLabel, act } from '../test-utils/editor-render';

const items = ( c ) => Array.from( c.querySelectorAll( '[role="treeitem"]' ) );
const labels = ( c ) => items( c ).map( ( li ) => li.querySelector( '.wee-nav__label' ).textContent );

describe( 'Navigator', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'lists the tree with type labels and levels', () => {
		const r = renderEditor( createElement( Navigator ), { tree: sampleTree() } );
		expect( labels( r.container ) ).toEqual( [ 'Container', 'Column', 'Heading', 'Text', 'Column' ] );
		expect( items( r.container ).map( ( li ) => li.getAttribute( 'aria-level' ) ) ).toEqual( [ '1', '2', '3', '3', '2' ] );
		expect( items( r.container )[ 0 ].querySelector( 'svg' ) ).not.toBeNull();
		r.unmount();
	} );

	it( 'click selects; hovering a row hovers the node', () => {
		const r = renderEditor( createElement( Navigator ), { tree: sampleTree() } );
		click( items( r.container )[ 2 ].querySelector( '.wee-nav__label' ) );
		expect( r.store.getState().selectedId ).toBe( 'n_00000c03' );
		expect( items( r.container )[ 2 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );
		act( () => {
			items( r.container )[ 3 ].querySelector( '.wee-nav__row' ).dispatchEvent( new MouseEvent( 'mouseover', { bubbles: true } ) );
		} );
		expect( r.store.getState().hoverId ).toBe( 'n_00000c04' );
		r.unmount();
	} );

	it( 'collapses and expands', () => {
		const r = renderEditor( createElement( Navigator ), { tree: sampleTree() } );
		click( byLabel( items( r.container )[ 1 ], 'Collapse' ) );
		expect( labels( r.container ) ).toEqual( [ 'Container', 'Column', 'Column' ] );
		expect( items( r.container )[ 1 ].getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		click( byLabel( items( r.container )[ 1 ], 'Expand' ) );
		expect( labels( r.container ) ).toHaveLength( 5 );
		r.unmount();
	} );

	it( 'hide (current device), duplicate and delete buttons', () => {
		const r = renderEditor( createElement( Navigator ), { tree: sampleTree() } );
		act( () => r.store.dispatch( setDevice( 'tablet' ) ) );
		click( byLabel( r.container, 'Hide Text on tablet' ) );
		expect( findNode( r.store.getState().tree, 'n_00000c04' ).advanced.hideOn ).toEqual( [ 'tablet' ] );
		expect( items( r.container )[ 3 ].className ).toContain( 'is-hidden' );
		click( byLabel( r.container, 'Hide Text on tablet' ) );
		expect( findNode( r.store.getState().tree, 'n_00000c04' ).advanced.hideOn ).toEqual( [] );
		click( byLabel( r.container, 'Duplicate Heading' ) );
		expect( labels( r.container ) ).toEqual( [ 'Container', 'Column', 'Heading', 'Heading', 'Text', 'Column' ] );
		click( byLabel( r.container, 'Delete Text' ) );
		expect( labels( r.container ) ).toEqual( [ 'Container', 'Column', 'Heading', 'Heading', 'Column' ] );
		r.unmount();
	} );

	it( 'shows an empty message and a close button', () => {
		const r = renderEditor( createElement( Navigator ) );
		expect( r.container.textContent ).toContain( 'The page is empty.' );
		act( () => r.store.dispatch( { type: 'TOGGLE_NAVIGATOR', open: true } ) );
		click( byLabel( r.container, 'Close navigator' ) );
		expect( r.store.getState().navigatorOpen ).toBe( false );
		r.unmount();
	} );
} );
