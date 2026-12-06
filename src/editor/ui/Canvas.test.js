/**
 * Canvas component with a fake canvas API on the real iframe window.
 */
import { createElement } from '@wordpress/element';
import { Canvas, frameStyle } from './Canvas';
import { ContextMenu } from './ContextMenu';
import { select, hover, setDevice, updateContent } from '../store/actions';
import { DEFAULT_DEVICES } from '../support/config';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, fakeApi, act, click, byText } from '../test-utils/editor-render';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await act( async () => {} );
	}
};

function attachCanvas( container ) {
	const iframe = container.querySelector( 'iframe' );
	const calls = [];
	iframe.contentWindow.weeCanvas = {
		setContent: ( html, css ) => calls.push( [ 'setContent', html, css ] ),
		setSelection: ( id ) => calls.push( [ 'setSelection', id ] ),
		setHover: ( id ) => calls.push( [ 'setHover', id ] ),
	};
	return { iframe, calls };
}

function post( iframe, data ) {
	act( () => {
		window.dispatchEvent(
			new MessageEvent( 'message', { data: { source: 'wee-canvas', ...data }, origin: window.location.origin, source: iframe.contentWindow } )
		);
	} );
}

describe( 'Canvas', () => {
	beforeEach( () => jest.useFakeTimers() );
	afterEach( () => {
		jest.useRealTimers();
		document.body.innerHTML = '';
	} );

	it( 'device frame widths', () => {
		expect( frameStyle( DEFAULT_DEVICES, 'desktop' ) ).toEqual( { width: '100%', minWidth: '1024px' } );
		expect( frameStyle( DEFAULT_DEVICES, 'tablet' ) ).toEqual( { width: '768px' } );
		expect( frameStyle( DEFAULT_DEVICES, 'mobile' ) ).toEqual( { width: '375px' } );
		expect( frameStyle( DEFAULT_DEVICES, 'tv' ) ).toEqual( {} );
	} );

	it( 'renders through POST /render (debounced) and pushes the HTML into the canvas', async () => {
		const api = fakeApi( { renderDocument: jest.fn( () => Promise.resolve( { html: '<div data-wee-id="n_00000c01"></div>', css: '.x{}' } ) ) } );
		const r = renderEditor( createElement( Canvas, {} ), { tree: sampleTree(), api } );
		const { calls } = attachCanvas( r.container );
		expect( r.container.querySelector( '[role="progressbar"]' ) ).not.toBeNull();
		act( () => jest.advanceTimersByTime( 150 ) );
		await flush();
		expect( api.renderDocument ).toHaveBeenCalledTimes( 1 );
		expect( api.renderDocument.mock.calls[ 0 ][ 0 ] ).toBe( 42 );
		expect( calls ).toContainEqual( [ 'setContent', '<div data-wee-id="n_00000c01"></div>', '.x{}' ] );
		expect( r.container.querySelector( '[role="progressbar"]' ) ).toBeNull();

		act( () => r.store.dispatch( updateContent( 'n_00000c03', { text: 'a' } ) ) );
		act( () => r.store.dispatch( updateContent( 'n_00000c03', { text: 'ab' } ) ) );
		act( () => jest.advanceTimersByTime( 150 ) );
		await flush();
		expect( api.renderDocument ).toHaveBeenCalledTimes( 2 );
		r.unmount();
	} );

	it( 'mirrors selection and hover into the canvas, and canvas events into the store', () => {
		const r = renderEditor( createElement( Canvas, {} ), { tree: sampleTree() } );
		const { iframe, calls } = attachCanvas( r.container );
		act( () => r.store.dispatch( select( 'n_00000c03' ) ) );
		act( () => r.store.dispatch( hover( 'n_00000c04' ) ) );
		expect( calls ).toEqual( [ [ 'setSelection', 'n_00000c03' ], [ 'setHover', 'n_00000c04' ] ] );
		post( iframe, { type: 'select', id: 'n_00000c05' } );
		expect( r.store.getState().selectedId ).toBe( 'n_00000c05' );
		post( iframe, { type: 'hover', id: null } );
		expect( r.store.getState().hoverId ).toBeNull();
		r.unmount();
	} );

	it( 'resizes the frame with the device', () => {
		const r = renderEditor( createElement( Canvas, {} ), { tree: sampleTree() } );
		act( () => r.store.dispatch( setDevice( 'tablet' ) ) );
		expect( r.container.querySelector( '.wee-canvas__frame' ).style.width ).toBe( '768px' );
		expect( r.container.querySelector( 'main' ).className ).toContain( 'wee-canvas--tablet' );
		r.unmount();
	} );

	it( 'scales the desktop frame to fit a narrow canvas area (P5), 1:1 when it fits', () => {
		const r = renderEditor( createElement( Canvas, {} ), { tree: sampleTree() } );
		const main = r.container.querySelector( 'main' );
		const frame = r.container.querySelector( '.wee-canvas__frame' );
		const iframe = r.container.querySelector( 'iframe' );
		const size = ( w, h ) => {
			Object.defineProperty( main, 'clientWidth', { configurable: true, value: w } );
			Object.defineProperty( main, 'clientHeight', { configurable: true, value: h } );
			act( () => window.dispatchEvent( new Event( 'resize' ) ) );
		};
		// jsdom computes no padding: the whole clientWidth is the area.
		size( 512, 600 );
		const need = parseFloat( iframe.style.width );
		expect( need ).toBeGreaterThanOrEqual( 1024 );
		expect( main.className ).toContain( 'is-scaled' );
		expect( iframe.style.transform ).toMatch( /^scale\(0\.\d+\)$/ );
		expect( parseFloat( frame.style.width ) ).toBeLessThanOrEqual( 512 );
		expect( frame.style.overflow ).toBe( 'hidden' );

		size( 1600, 800 );
		expect( main.className ).not.toContain( 'is-scaled' );
		expect( iframe.style.transform ).toBe( '' );
		expect( frame.style.width ).toBe( '100%' );
		r.unmount();
	} );

	it( 'empty page: "Add your first container" inserts a 1/1 container', () => {
		const r = renderEditor( createElement( Canvas, {} ) );
		const add = byText( r.container, 'button', 'Add your first container' );
		click( add );
		const root = r.store.getState().tree.root;
		expect( root ).toHaveLength( 1 );
		expect( root[ 0 ].children.map( ( c ) => c.content.width ) ).toEqual( [ '1_1' ] );
		expect( byText( r.container, 'button', 'Add your first container' ) ).toBeNull();
		r.unmount();
	} );

	it( 'context menu and key events from the canvas', () => {
		const onContextMenu = jest.fn();
		const onCanvasKey = jest.fn();
		const r = renderEditor( createElement( Canvas, { onContextMenu, onCanvasKey } ), { tree: sampleTree() } );
		const { iframe } = attachCanvas( r.container );
		post( iframe, { type: 'contextmenu', id: 'n_00000c03', x: 5, y: 7 } );
		expect( onContextMenu ).toHaveBeenCalledWith( { id: 'n_00000c03', x: 5, y: 7 } );
		expect( r.store.getState().selectedId ).toBe( 'n_00000c03' );
		post( iframe, { type: 'keydown', key: 'z', ctrlKey: true } );
		expect( onCanvasKey.mock.calls[ 0 ][ 0 ] ).toMatchObject( { key: 'z', ctrlKey: true, target: null } );
		r.unmount();
	} );
} );

describe( 'ContextMenu (P2 stub)', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'duplicates and deletes, then closes', () => {
		const onClose = jest.fn();
		const r = renderEditor( createElement( ContextMenu, { menu: { id: 'n_00000c03', x: 1, y: 2 }, onClose } ), { tree: sampleTree() } );
		const menu = r.container.querySelector( '[role="menu"]' );
		expect( menu.style.left ).toBe( '1px' );
		click( byText( r.container, '[role="menuitem"]', 'Duplicate' ) );
		expect( r.store.getState().tree.root[ 0 ].children[ 0 ].children ).toHaveLength( 3 );
		click( byText( r.container, '[role="menuitem"]', 'Delete' ) );
		expect( r.store.getState().tree.root[ 0 ].children[ 0 ].children ).toHaveLength( 2 );
		expect( onClose ).toHaveBeenCalledTimes( 2 );
		r.unmount();
	} );

	it( 'renders nothing without a menu', () => {
		const r = renderEditor( createElement( ContextMenu, { menu: null, onClose: () => {} } ) );
		expect( r.container.innerHTML ).toBe( '' );
		r.unmount();
	} );
} );
