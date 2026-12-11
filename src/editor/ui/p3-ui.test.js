/**
 * P3 UI: context menu, multi-select settings, insert target in the
 * Elements tab, keyboard shortcuts popover, lock banner, Navigator
 * multi-select, right click and drag.
 */
import { createElement } from '@wordpress/element';
import { ContextMenu } from './ContextMenu';
import { Panel } from './Panel';
import { TopBar } from './TopBar';
import { Navigator } from './Navigator';
import { LockBanner } from './LockBanner';
import { select, setDevice, setInsertTarget } from '../store/actions';
import { findNode, locate } from '../model/tree';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, renderPlain, click, byText, byLabel, change, key, act } from '../test-utils/editor-render';

const kids = ( r, id ) => locate( r.store.getState().tree, id ).node.children.map( ( c ) => c.id );
const item = ( r, label ) => byText( r.container, '[role="menuitem"]', label );

afterEach( () => ( document.body.innerHTML = '' ) );

describe( 'ContextMenu (P3)', () => {
	const menuFor = ( id, extra = {} ) => {
		const onClose = jest.fn();
		const clipboard = { copyFromMenu: jest.fn( () => true ), pasteFromMenu: jest.fn( () => Promise.resolve( true ) ) };
		const r = renderEditor( createElement( ContextMenu, { menu: { id, x: 1, y: 2 }, onClose, clipboard, ...extra } ), { tree: sampleTree() } );
		return { r, onClose, clipboard };
	};

	it( 'has every item; move up/down and select parent work; disabled items at the edges', () => {
		const { r, onClose } = menuFor( 'n_00000c04' );
		[ 'Duplicate', 'Delete', 'Copy', 'Paste', 'Move up', 'Move down', 'Select parent', 'Save as template' ].forEach( ( l ) => expect( item( r, l ) ).not.toBeNull() );
		expect( item( r, 'Move down' ).disabled ).toBe( true );
		// P4b: active when the editor passes onSaveTemplate (see templates.test.js).
		expect( item( r, 'Save as template' ).disabled ).toBe( true );
		expect( item( r, 'Save as template' ).getAttribute( 'data-hint' ) ).toBeNull();
		click( item( r, 'Move up' ) );
		expect( kids( r, 'n_00000c02' ) ).toEqual( [ 'n_00000c04', 'n_00000c03' ] );
		click( item( r, 'Select parent' ) );
		expect( r.store.getState().selectedId ).toBe( 'n_00000c02' );
		expect( onClose ).toHaveBeenCalledTimes( 2 );
		r.unmount();
	} );

	it( 'Copy and Paste use the clipboard', () => {
		const { r, clipboard, onClose } = menuFor( 'n_00000c03' );
		click( item( r, 'Copy' ) );
		click( item( r, 'Paste' ) );
		expect( clipboard.copyFromMenu ).toHaveBeenCalled();
		expect( clipboard.pasteFromMenu ).toHaveBeenCalled();
		expect( onClose ).toHaveBeenCalledTimes( 2 );
		r.unmount();
	} );

	it( '"Hide on <device>" is a slide toggle (role=switch) for the current device', () => {
		const { r } = menuFor( 'n_00000c03' );
		act( () => r.store.dispatch( setDevice( 'mobile' ) ) );
		const sw = r.container.querySelector( '[role="switch"]' );
		expect( r.container.querySelector( 'input[type="checkbox"]' ) ).toBeNull();
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'false' );
		expect( r.container.textContent ).toContain( 'Hide on Mobile' );
		click( sw );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).advanced.hideOn ).toEqual( [ 'mobile' ] );
		expect( r.container.querySelector( '[role="switch"]' ).getAttribute( 'aria-checked' ) ).toBe( 'true' );
		r.unmount();
	} );

	it( 'acts on the whole selection when the node is in it; arrow keys move the focus', () => {
		const { r } = menuFor( 'n_00000c03' );
		act( () => {
			r.store.dispatch( select( 'n_00000c03' ) );
			r.store.dispatch( select( 'n_00000c04', 'toggle' ) );
		} );
		const menu = r.container.querySelector( '[role="menu"]' );
		key( menu, 'keydown', 'ArrowDown' );
		expect( document.activeElement.textContent ).toBe( 'Delete' );
		click( item( r, 'Duplicate' ) );
		expect( kids( r, 'n_00000c02' ) ).toHaveLength( 4 );
		r.unmount();
	} );
} );

describe( 'Settings with several nodes selected', () => {
	it( 'shows "N elements selected" and only the shared Advanced settings', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		act( () => {
			r.store.dispatch( select( 'n_00000c03' ) );
			r.store.dispatch( select( 'n_00000c04', 'toggle' ) );
		} );
		expect( r.container.textContent ).toContain( '2 elements selected' );
		expect( byText( r.container, '[role="tab"]', 'General' ) ).toBeNull();
		const switches = r.container.querySelectorAll( '[role="switch"]' );
		expect( switches ).toHaveLength( 3 );
		click( switches[ 2 ] );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).advanced.hideOn ).toEqual( [ 'mobile' ] );
		expect( findNode( r.store.getState().tree, 'n_00000c04' ).advanced.hideOn ).toEqual( [ 'mobile' ] );
		change( r.container.querySelector( 'input[type="text"]' ), 'promo' );
		expect( findNode( r.store.getState().tree, 'n_00000c04' ).advanced.cssClass ).toBe( 'promo' );
		click( byText( r.container, 'button', 'Clear selection' ) );
		expect( r.store.getState().selectedIds ).toEqual( [] );
		r.unmount();
	} );
} );

describe( 'Elements tab insert target', () => {
	it( 'a "+" target takes the next click, can be cancelled, and falls back when refused', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		act( () => r.store.dispatch( setInsertTarget( { parentId: 'n_00000c02', index: 1 } ) ) );
		expect( r.container.querySelector( '.wee-elements__target' ).textContent ).toContain( 'Column' );
		click( r.container.querySelector( '.wee-element-tile[data-type="image"]' ) );
		expect( locate( r.store.getState().tree, 'n_00000c02' ).node.children[ 1 ].type ).toBe( 'image' );
		expect( r.store.getState().insertTarget ).toBeNull();

		act( () => r.store.dispatch( setInsertTarget( { parentId: 'n_00000c02', index: 0 } ) ) );
		act( () => r.store.dispatch( { type: 'SET_PANEL_TAB', tab: 'elements' } ) );
		click( byText( r.container, 'button', 'Cancel' ) );
		expect( r.store.getState().insertTarget ).toBeNull();

		// A column cannot go into a column: the normal placement is used.
		act( () => r.store.dispatch( setInsertTarget( { parentId: 'n_00000c05', index: 0 } ) ) );
		click( r.container.querySelector( '.wee-element-tile[data-type="column"]' ) );
		expect( kids( r, 'n_00000c05' ) ).toEqual( [] );
		expect( kids( r, 'n_00000c01' ) ).toHaveLength( 3 );
		r.unmount();
	} );
} );

describe( 'TopBar keyboard shortcuts popover', () => {
	it( 'opens from "?" and closes with Escape', () => {
		const r = renderEditor( createElement( TopBar, { onSave: () => {} } ) );
		const help = byLabel( r.container, 'Keyboard shortcuts' );
		click( help );
		const dialog = r.container.querySelector( '[role="dialog"]' );
		expect( dialog ).not.toBeNull();
		expect( dialog.textContent ).toContain( 'Select parent' );
		expect( dialog.querySelectorAll( 'kbd' ).length ).toBeGreaterThan( 10 );
		key( dialog, 'keydown', 'Escape' );
		expect( r.container.querySelector( '[role="dialog"]' ) ).toBeNull();
		r.unmount();
	} );
} );

describe( 'LockBanner', () => {
	it( 'shows who edits the page and a Take over link', () => {
		const p = renderPlain( createElement( LockBanner, { lock: { locked: true, name: 'Alice', takeOverUrl: 'http://x/?take_over=1' } } ) );
		expect( p.container.textContent ).toContain( 'Being edited by Alice' );
		expect( byText( p.container, 'a', 'Take over' ).getAttribute( 'href' ) ).toBe( 'http://x/?take_over=1' );
		p.rerender( createElement( LockBanner, { lock: { locked: false } } ) );
		expect( p.container.innerHTML ).toBe( '' );
		p.unmount();
	} );
} );

describe( 'Navigator (P3)', () => {
	const rows = ( c ) => Array.from( c.querySelectorAll( 'li[data-wee-id]' ) );

	it( 'Shift/Ctrl-click adds to the selection; right click opens the menu', () => {
		const onContextMenu = jest.fn();
		const r = renderEditor( createElement( Navigator, { onContextMenu } ), { tree: sampleTree() } );
		click( rows( r.container )[ 2 ].querySelector( '.wee-nav__label' ) );
		act( () => {
			rows( r.container )[ 3 ].querySelector( '.wee-nav__label' ).dispatchEvent( new MouseEvent( 'click', { bubbles: true, ctrlKey: true } ) );
		} );
		expect( r.store.getState().selectedIds ).toEqual( [ 'n_00000c03', 'n_00000c04' ] );
		expect( rows( r.container ).filter( ( li ) => li.getAttribute( 'aria-selected' ) === 'true' ) ).toHaveLength( 2 );
		act( () => {
			rows( r.container )[ 4 ].querySelector( '.wee-nav__row' ).dispatchEvent( new MouseEvent( 'contextmenu', { bubbles: true, cancelable: true, clientX: 9, clientY: 8 } ) );
		} );
		expect( onContextMenu ).toHaveBeenCalledWith( { id: 'n_00000c05', x: 9, y: 8 } );
		expect( r.store.getState().selectedId ).toBe( 'n_00000c05' );
		r.unmount();
	} );

	it( 'auto-scrolls near the bottom edge while dragging a row (P5) and stops on release', () => {
		jest.useFakeTimers();
		const r = renderEditor( createElement( Navigator ), { tree: sampleTree() } );
		const pane = r.container.querySelector( '.wee-navigator' );
		let top = 0;
		pane.getBoundingClientRect = () => ( { left: 0, top: 0, width: 280, height: 100, right: 280, bottom: 100 } );
		Object.defineProperty( pane, 'scrollTop', {
			configurable: true,
			get: () => top,
			set: ( v ) => ( top = Math.max( 0, Math.min( 300, v ) ) ),
		} );
		rows( r.container ).forEach( ( li, i ) => {
			li.getBoundingClientRect = () => ( { left: 0, top: i * 20 - top, width: 280, height: 20, right: 280, bottom: i * 20 + 20 - top } );
		} );
		const label = rows( r.container )[ 2 ].querySelector( '.wee-nav__label' );
		const pe = ( type, y ) => new MouseEvent( type, { bubbles: true, cancelable: true, clientX: 50, clientY: y } );
		act( () => {
			label.dispatchEvent( pe( 'pointerdown', 45 ) );
			document.dispatchEvent( pe( 'pointermove', 60 ) );
		} );
		act( () => jest.advanceTimersByTime( 100 ) );
		expect( top ).toBe( 0 );
		act( () => document.dispatchEvent( pe( 'pointermove', 98 ) ) );
		act( () => jest.advanceTimersByTime( 100 ) );
		expect( top ).toBeGreaterThan( 0 );
		act( () => document.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true, cancelable: true } ) ) );
		const stopped = top;
		act( () => jest.advanceTimersByTime( 200 ) );
		expect( top ).toBe( stopped );
		r.unmount();
		jest.useRealTimers();
	} );

	it( 'drags a row onto another column (pointer events, shared dropTarget)', () => {
		const r = renderEditor( createElement( Navigator ), { tree: sampleTree() } );
		// Row boxes: each li contains its children (vertical list, 20px rows).
		const box = { n_00000c01: [ 0, 100 ], n_00000c02: [ 20, 60 ], n_00000c03: [ 40, 20 ], n_00000c04: [ 60, 20 ], n_00000c05: [ 80, 20 ] };
		rows( r.container ).forEach( ( li ) => {
			const [ top, h ] = box[ li.getAttribute( 'data-wee-id' ) ];
			li.getBoundingClientRect = () => ( { left: 0, top, width: 280, height: h, right: 280, bottom: top + h } );
		} );
		const label = rows( r.container )[ 2 ].querySelector( '.wee-nav__label' );
		const pe = ( type, y ) => new MouseEvent( type, { bubbles: true, cancelable: true, clientX: 50, clientY: y } );
		act( () => {
			label.dispatchEvent( pe( 'pointerdown', 45 ) );
			document.dispatchEvent( pe( 'pointermove', 60 ) );
			document.dispatchEvent( pe( 'pointermove', 90 ) );
		} );
		expect( r.container.querySelector( '.wee-nav__drop' ) ).not.toBeNull();
		act( () => document.dispatchEvent( pe( 'pointerup', 90 ) ) );
		expect( kids( r, 'n_00000c05' ) ).toEqual( [ 'n_00000c03' ] );
		expect( r.container.querySelector( '.wee-nav__drop' ) ).toBeNull();
		// The click after a drag does not select.
		expect( r.store.getState().selectedId ).toBeNull();
		click( label );
		expect( r.store.getState().selectedId ).toBeNull();
		r.unmount();
	} );
} );
