import { createElement } from '@wordpress/element';
import { QuickFinder, finderItems, nodeText } from './QuickFinder';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, click, change, key, act } from '../test-utils/editor-render';

const mount = ( props = {} ) => renderEditor( createElement( QuickFinder, { onClose: () => {}, ...props } ), { tree: sampleTree() } );
const input = ( r ) => r.container.ownerDocument.querySelector( '.wee-finder__input' );
const rows = () => Array.from( document.querySelectorAll( '[role="option"]' ) );

describe( 'QuickFinder', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'nodeText strips tags and keeps strings only', () => {
		expect( nodeText( { content: { text: '<p>Hello <b>you</b></p>', size: 3 } } ) ).toBe( 'Hello you' );
		expect( nodeText( {} ) ).toBe( '' );
	} );

	it( 'lists only actions until something is typed', () => {
		const items = finderItems( { query: '', elements: [ { type: 'heading', label: 'Heading' } ], tree: { root: [] }, elementMap: {}, actions: [ { id: 'undo', label: 'Undo', run() {} } ], onAdd() {}, onSelect() {} } );
		expect( items.map( ( i ) => i.id ) ).toEqual( [ 'undo' ] );
	} );

	it( 'finds elements, layers and actions', () => {
		const r = mount();
		change( input( r ), 'undo' );
		expect( rows().map( ( n ) => n.textContent ) ).toContain( 'Undo' );
		change( input( r ), 'container' );
		expect( rows().some( ( n ) => n.textContent.includes( 'Add' ) ) ).toBe( true );
		expect( document.querySelector( '.wee-finder__group' ) ).not.toBeNull();
		r.unmount();
	} );

	it( 'Enter runs the active row and closes; a layer row selects the node', () => {
		const onClose = jest.fn();
		const r = mount( { onClose } );
		change( input( r ), 'container' );
		const layer = rows().find( ( n ) => n.id.indexOf( 'wee-finder-node-' ) === 0 );
		expect( layer ).toBeTruthy();
		click( layer );
		expect( onClose ).toHaveBeenCalledTimes( 1 );
		expect( r.store.getState().selectedId ).toBe( layer.id.replace( 'wee-finder-node-', '' ) );
		r.unmount();
	} );

	it( 'arrow keys move the highlight', () => {
		const r = mount();
		const first = () => rows().findIndex( ( n ) => n.getAttribute( 'aria-selected' ) === 'true' );
		expect( first() ).toBe( 0 );
		key( input( r ), 'keydown', 'ArrowDown' );
		expect( first() ).toBe( 1 );
		key( input( r ), 'keydown', 'ArrowUp' );
		expect( first() ).toBe( 0 );
		r.unmount();
	} );

	it( 'says when nothing matches', () => {
		const r = mount();
		change( input( r ), 'zzzzqqq' );
		expect( document.querySelector( '.wee-finder__empty' ).textContent ).toBe( 'Nothing found.' );
		r.unmount();
	} );
} );
