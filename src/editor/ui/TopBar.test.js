import { createElement } from '@wordpress/element';
import { TopBar, SplitExit, saveButtonState } from './TopBar';
import { updateContent, setSaving } from '../store/actions';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, click, byLabel, act } from '../test-utils/editor-render';

describe( 'TopBar', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'shows the title, exit and preview links', () => {
		const r = renderEditor( createElement( TopBar, { onSave: () => {} } ), { tree: sampleTree() } );
		expect( r.container.querySelector( 'h1' ).textContent ).toBe( 'Test page' );
		expect( byLabel( r.container, 'Exit editor' ).getAttribute( 'href' ) ).toBe( 'http://localhost/wp-admin/edit.php?post_type=page' );
		click( byLabel( r.container, 'More save options' ) );
		const preview = byLabel( r.container, 'View Page (opens in a new tab)' );
		expect( preview.getAttribute( 'target' ) ).toBe( '_blank' );
		expect( preview.getAttribute( 'rel' ) ).toBe( 'noopener noreferrer' );
		r.unmount();
	} );

	it( 'exit menu offers Previous Page and Page Options', () => {
		const optionsUrl = 'http://localhost/wp-admin/post.php?post=1&action=edit#weelloow_page_options';
		const r = renderEditor( createElement( SplitExit, { exitUrl: 'http://localhost/back/', optionsUrl } ) );
		click( byLabel( r.container, 'More exit options' ) );
		const items = Array.from( r.container.querySelectorAll( '[role="menuitem"]' ) );
		expect( items.map( ( i ) => [ i.textContent, i.getAttribute( 'href' ) ] ) ).toEqual( [
			[ 'Previous Page', 'http://localhost/back/' ],
			[ 'Page Options', optionsUrl ],
		] );
		r.unmount();
		const plain = renderEditor( createElement( SplitExit, { exitUrl: 'http://localhost/back/', optionsUrl: '' } ) );
		expect( byLabel( plain.container, 'More exit options' ) ).toBeFalsy();
		plain.unmount();
		const template = renderEditor( createElement( SplitExit, { exitUrl: 'http://localhost/back/', optionsUrl: '', dashboardUrl: 'http://localhost/wp-admin/' } ) );
		click( byLabel( template.container, 'More exit options' ) );
		expect( Array.from( template.container.querySelectorAll( '[role="menuitem"]' ) ).map( ( i ) => i.textContent ) ).toEqual( [ 'Previous Page', 'Dashboard' ] );
		template.unmount();
	} );

	it( 'switches devices', () => {
		const r = renderEditor( createElement( TopBar, { onSave: () => {} } ) );
		expect( byLabel( r.container, 'Desktop' ).getAttribute( 'aria-pressed' ) ).toBe( 'true' );
		click( byLabel( r.container, 'Mobile' ) );
		expect( r.store.getState().device ).toBe( 'mobile' );
		expect( byLabel( r.container, 'Mobile' ).getAttribute( 'aria-pressed' ) ).toBe( 'true' );
		expect( byLabel( r.container, 'Desktop' ).getAttribute( 'aria-pressed' ) ).toBe( 'false' );
		r.unmount();
	} );

	it( 'undo/redo buttons follow the history; navigator toggles', () => {
		const r = renderEditor( createElement( TopBar, { onSave: () => {} } ), { tree: sampleTree() } );
		const undoBtn = () => byLabel( r.container, 'Undo' );
		const redoBtn = () => byLabel( r.container, 'Redo' );
		expect( undoBtn().disabled ).toBe( true );
		act( () => r.store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) ) );
		expect( undoBtn().disabled ).toBe( false );
		click( undoBtn() );
		expect( redoBtn().disabled ).toBe( false );
		click( redoBtn() );
		expect( redoBtn().disabled ).toBe( true );
		click( byLabel( r.container, 'Navigator' ) );
		expect( r.store.getState().navigatorOpen ).toBe( true );
		r.unmount();
	} );

	it( 'save button states', () => {
		const onSave = jest.fn();
		const r = renderEditor( createElement( TopBar, { onSave } ), { tree: sampleTree() } );
		const btn = () => r.container.querySelector( '.wee-save' );
		expect( btn().textContent ).toBe( 'Saved' );
		expect( btn().disabled ).toBe( true );
		act( () => r.store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) ) );
		expect( btn().textContent ).toBe( 'Update' );
		click( btn() );
		expect( onSave ).toHaveBeenCalledTimes( 1 );
		act( () => r.store.dispatch( setSaving( true ) ) );
		expect( btn().textContent ).toBe( 'Saving…' );
		act( () => r.store.dispatch( setSaving( false, 'x' ) ) );
		expect( btn().textContent ).toBe( 'Retry save' );
		expect( saveButtonState( { dirty: true }, 'draft' ).label ).toBe( 'Publish' );
		r.unmount();
	} );

	it( 'says Update for live posts and Publish for unpublished ones', () => {
		[ 'publish', 'future', 'private' ].forEach( ( status ) =>
			expect( saveButtonState( { dirty: true }, status ).label ).toBe( 'Update' )
		);
		[ 'draft', 'auto-draft', 'pending' ].forEach( ( status ) =>
			expect( saveButtonState( { dirty: true }, status ).label ).toBe( 'Publish' )
		);
	} );

	it( 'shows an unsaved-changes indicator while dirty', () => {
		const r = renderEditor( createElement( TopBar, { onSave: () => {} } ), { tree: sampleTree() } );
		const indicator = () => r.container.querySelector( '.wee-topbar__unsaved' );
		expect( indicator() ).toBeNull();
		act( () => r.store.dispatch( updateContent( 'n_00000c03', { text: 'x' } ) ) );
		expect( indicator().textContent ).toBe( 'Unsaved changes' );
		act( () => r.store.dispatch( setSaving( true ) ) );
		expect( indicator() ).toBeNull();
		r.unmount();
	} );
} );
