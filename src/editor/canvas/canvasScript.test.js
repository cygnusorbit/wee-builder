/**
 * assets/canvas.js (the script of the canvas page, plain ES5) against the
 * contract of CanvasBridge: run in its own document with a fake iframe
 * window whose parent is a fake host window, then driven through a real
 * bridge.
 */
import fs from 'fs';
import path from 'path';
import { createCanvasBridge } from './CanvasBridge';

const SOURCE = fs.readFileSync( path.resolve( __dirname, '../../../assets/canvas.js' ), 'utf8' );
const ORIGIN = 'http://localhost:8860';

function setup() {
	const doc = document.implementation.createHTMLDocument( 'canvas' );
	const root = doc.createElement( 'div' );
	root.id = 'wee-canvas-root';
	doc.body.appendChild( root );

	const listeners = [];
	const events = [];
	const host = {
		location: { origin: ORIGIN },
		addEventListener: ( type, fn ) => type === 'message' && listeners.push( fn ),
		removeEventListener: ( type, fn ) => listeners.splice( listeners.indexOf( fn ), 1 ),
	};
	const frame = {
		location: { origin: ORIGIN, protocol: 'http:', host: 'localhost:8860' },
		parent: {
			postMessage: ( data, origin ) =>
				listeners.slice().forEach( ( fn ) => fn( { data: JSON.parse( JSON.stringify( data ) ), origin, source: frame } ) ),
		},
	};
	const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: host, onEvent: ( d ) => events.push( d ) } );
	// eslint-disable-next-line no-new-func
	new Function( 'window', 'document', SOURCE )( frame, doc );
	return { doc, root, frame, bridge, events };
}

const HTML =
	'<div class="wee-container wee-n-n_00000001" data-wee-id="n_00000001" data-wee-type="container">' +
	'<div class="wee-column wee-n-n_00000002" data-wee-id="n_00000002" data-wee-type="column">' +
	'<h2 class="wee-heading" data-wee-id="n_00000003" data-wee-type="heading">Hi <em>there</em></h2>' +
	'<a class="wee-button" href="https://example.com/" data-wee-id="n_00000004" data-wee-type="button">Go</a>' +
	'</div></div>';

const fire = ( el, type, init = {} ) => {
	const event = new MouseEvent( type, { bubbles: true, cancelable: true, ...init } );
	el.dispatchEvent( event );
	return event;
};

describe( 'assets/canvas.js', () => {
	it( 'is plain ES5 (no build step)', () => {
		const code = SOURCE.replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /\/\/[^\n]*/g, '' );
		[ '=>', '`', /\blet\s/, /\bconst\s/, /\bclass\s/, '...', /\basync\b/, /\bawait\b/ ].forEach( ( bad ) => {
			if ( typeof bad === 'string' ) {
				expect( code.includes( bad ) ).toBe( false );
			} else {
				expect( bad.test( code ) ).toBe( false );
			}
		} );
	} );

	it( 'posts ready, and the bridge sends content, selection and hover', () => {
		const { root, doc, bridge, events } = setup();
		expect( events ).toEqual( [ { source: 'wee-canvas', type: 'ready' } ] );
		expect( bridge.setContent( HTML, '.wee-n-n_00000003{color:red}' ) ).toBe( true );
		expect( root.querySelectorAll( '[data-wee-id]' ) ).toHaveLength( 4 );
		expect( doc.getElementById( 'wee-canvas-css' ).textContent ).toBe( '.wee-n-n_00000003{color:red}' );

		bridge.setSelection( 'n_00000003' );
		bridge.setHover( 'n_00000002' );
		expect( root.querySelector( '.wee-canvas-selected' ).getAttribute( 'data-wee-id' ) ).toBe( 'n_00000003' );
		expect( root.querySelector( '.wee-canvas-hover' ).getAttribute( 'data-wee-id' ) ).toBe( 'n_00000002' );

		// New content keeps the marks on the same ids.
		bridge.setContent( HTML, '' );
		expect( root.querySelector( '.wee-canvas-selected' ).getAttribute( 'data-wee-id' ) ).toBe( 'n_00000003' );
		expect( doc.getElementById( 'wee-canvas-css' ).textContent ).toBe( '' );

		bridge.setSelection( null );
		bridge.setHover( 'n_99999999' );
		expect( root.querySelectorAll( '.wee-canvas-selected, .wee-canvas-hover' ) ).toHaveLength( 0 );
		bridge.destroy();
	} );

	it( 'clicks select the innermost node and never follow links', () => {
		const { root, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		const click = fire( root.querySelector( 'em' ), 'click' );
		expect( click.defaultPrevented ).toBe( true );
		expect( events.pop() ).toEqual( { source: 'wee-canvas', type: 'select', id: 'n_00000003' } );
		expect( fire( root.querySelector( 'a' ), 'click' ).defaultPrevented ).toBe( true );
		expect( events.pop() ).toEqual( { source: 'wee-canvas', type: 'select', id: 'n_00000004' } );
		fire( root, 'click' );
		expect( events.pop() ).toEqual( { source: 'wee-canvas', type: 'select', id: null } );
		bridge.destroy();
	} );

	it( 'reports hover changes once, and null when the pointer leaves', () => {
		const { root, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		events.length = 0;
		fire( root.querySelector( 'em' ), 'mouseover' );
		fire( root.querySelector( 'h2' ), 'mouseover' );
		fire( root.querySelector( '.wee-column' ), 'mouseover' );
		fire( root.querySelector( '.wee-column' ), 'mouseout', { relatedTarget: null } );
		expect( events ).toEqual( [
			{ source: 'wee-canvas', type: 'hover', id: 'n_00000003' },
			{ source: 'wee-canvas', type: 'hover', id: 'n_00000002' },
			{ source: 'wee-canvas', type: 'hover', id: null },
		] );
		bridge.destroy();
	} );

	it( 'sends right clicks with coordinates and blocks the browser menu', () => {
		const { root, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		const e = fire( root.querySelector( 'h2' ), 'contextmenu', { clientX: 30, clientY: 40 } );
		expect( e.defaultPrevented ).toBe( true );
		expect( events.pop() ).toEqual( { source: 'wee-canvas', type: 'contextmenu', id: 'n_00000003', x: 30, y: 40 } );
		bridge.destroy();
	} );

	it( 'forwards editor shortcuts only', () => {
		const { doc, bridge, events } = setup();
		events.length = 0;
		const key = ( init ) => {
			const e = new KeyboardEvent( 'keydown', { bubbles: true, cancelable: true, ...init } );
			doc.body.dispatchEvent( e );
			return e;
		};
		expect( key( { key: 's', ctrlKey: true } ).defaultPrevented ).toBe( true );
		key( { key: 'Z', metaKey: true, shiftKey: true } );
		key( { key: 'Delete' } );
		key( { key: 'Escape' } );
		expect( key( { key: 'a' } ).defaultPrevented ).toBe( false );
		// P5: Ctrl+C runs in the canvas through the editor clipboard (handleKey);
		// none configured here, so the default stays and nothing is forwarded.
		expect( key( { key: 'c', ctrlKey: true } ).defaultPrevented ).toBe( false );
		expect( events.map( ( e ) => [ e.type, e.key, e.ctrlKey, e.metaKey, e.shiftKey ] ) ).toEqual( [
			[ 'keydown', 's', true, false, false ],
			[ 'keydown', 'Z', false, true, true ],
			[ 'keydown', 'Delete', false, false, false ],
			[ 'keydown', 'Escape', false, false, false ],
		] );
		bridge.destroy();
	} );

	it( 'keeps forms in the content inert', () => {
		const { root, bridge } = setup();
		bridge.setContent( '<form data-wee-id="n_0000000f" data-wee-type="x"><button>Send</button></form>', '' );
		const submit = new Event( 'submit', { bubbles: true, cancelable: true } );
		root.querySelector( 'form' ).dispatchEvent( submit );
		expect( submit.defaultPrevented ).toBe( true );
		bridge.destroy();
	} );
} );
