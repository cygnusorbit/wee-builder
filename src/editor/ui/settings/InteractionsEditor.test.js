import { createElement } from '@wordpress/element';
import { renderEditor, makeStore, click, byLabel, byText, pick } from '../../test-utils/editor-render';
import { useSelect } from '../../store/context';
import { findNode } from '../../model/tree';
import { InteractionsEditor } from './InteractionsEditor';

function Host() {
	const node = useSelect( ( s ) => findNode( s.tree, 'n1' ) );
	return createElement( InteractionsEditor, { node } );
}

const tree = { version: 1, root: [ { id: 'n1', type: 'heading', content: {}, style: {}, advanced: {}, children: [] } ] };
const saved = ( store ) => findNode( store.getState().tree, 'n1' ).advanced.interactions;

describe( 'InteractionsEditor', () => {
	it( 'adds, edits and removes an interaction', () => {
		const { store } = makeStore( { tree } );
		const view = renderEditor( createElement( Host ), { store } );
		const { container } = view;

		click( byLabel( container, 'Add interaction' ) );
		expect( saved( store ) ).toHaveLength( 1 );
		expect( container.querySelector( '.wee-ix-item__label' ).textContent ).toBe( 'On page load: Fade in' );

		const trigger = Array.from( container.querySelectorAll( '.wee-dropdown__trigger, [aria-haspopup="listbox"]' ) )[ 0 ];
		pick( trigger, 'hover' );
		expect( saved( store )[ 0 ].trigger ).toBe( 'hover' );
		expect( container.querySelector( '.wee-ix-item__label' ).textContent ).toBe( 'On hover: Fade in' );

		click( byText( container, '.wee-ix-subtab', 'Settings' ) );
		expect( container.querySelectorAll( '[role="switch"]' ) ).toHaveLength( 3 );
		click( container.querySelectorAll( '[role="switch"]' )[ 2 ] );
		expect( saved( store )[ 0 ].devices ).toEqual( [ 'desktop', 'tablet' ] );

		click( byLabel( container, 'Remove interaction' ) );
		expect( saved( store ) ).toBeUndefined();
		view.unmount();
	} );

	it( 'a scroll trigger shows start / end and hides duration', () => {
		const { store } = makeStore( { tree: { version: 1, root: [ { ...tree.root[ 0 ], advanced: { interactions: [ { trigger: 'scroll' } ] } } ] } } );
		const view = renderEditor( createElement( Host ), { store } );
		const text = view.container.textContent;
		expect( text ).toContain( 'Start' );
		expect( text ).toContain( 'Relative to' );
		expect( text ).not.toContain( 'Duration' );
		view.unmount();
	} );
} );
