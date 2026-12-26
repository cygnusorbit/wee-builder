/**
 * P3 canvas scripts: assets/canvas.js (core additions) with
 * canvas-overlay.js, canvas-inline.js and canvas-drag.js, run together in
 * their own document with a fake iframe window (as canvasScript.test.js),
 * driven through a real CanvasBridge.
 */
import fs from 'fs';
import path from 'path';
import { createCanvasBridge } from './CanvasBridge';

const read = ( f ) => fs.readFileSync( path.resolve( __dirname, '../../../assets/' + f ), 'utf8' );
const FILES = [ 'canvas.js', 'canvas-overlay.js', 'canvas-inline.js', 'canvas-fonts.js', 'canvas-drag.js' ];
const SOURCES = FILES.map( read );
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
		prompt: () => 'https://example.com/',
	};
	const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: host, onEvent: ( d ) => events.push( d ) } );
	SOURCES.forEach( ( src ) => {
		// eslint-disable-next-line no-new-func
		new Function( 'window', 'document', src )( frame, doc );
	} );
	return { doc, root, frame, bridge, events };
}

const HTML =
	'<div class="wee-container" data-wee-id="n_00000001" data-wee-type="container">' +
	'<div class="wee-column" data-wee-id="n_00000002" data-wee-type="column">' +
	'<h2 class="wee-heading" data-wee-id="n_00000003" data-wee-type="heading">Hi there</h2>' +
	'<p class="wee-text" data-wee-id="n_00000004" data-wee-type="text">Some <b>bold</b></p>' +
	'</div>' +
	'<div class="wee-column wee-is-empty" data-wee-id="n_00000005" data-wee-type="column"></div>' +
	'</div>';

const fire = ( el, type, init = {} ) => {
	const event = new MouseEvent( type, { bubbles: true, cancelable: true, ...init } );
	el.dispatchEvent( event );
	return event;
};
const keydown = ( el, init ) => {
	const e = new KeyboardEvent( 'keydown', { bubbles: true, cancelable: true, ...init } );
	el.dispatchEvent( e );
	return e;
};
const last = ( events, type ) => [ ...events ].reverse().find( ( e ) => e.type === type );

const CONFIG = {
	labels: { container: 'Container', column: 'Column', heading: 'Heading', text: 'Text' },
	editable: { heading: { field: 'text', mode: 'plain' }, text: { field: 'html', mode: 'rich' } },
	i18n: { duplicate: 'Duplicate it' },
	sanitize: ( html ) => html.replace( /<(?!\/?(b|strong|em|i|u|br)\b)[^>]*>/g, '' ),
};

describe( 'canvas extensions (P3)', () => {
	it( 'are plain ES5', () => {
		SOURCES.forEach( ( src, i ) => {
			const code = src.replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /\/\/[^\n]*/g, '' );
			[ '=>', '`', /\blet\s/, /\bconst\s/, /\bclass\s/, '...', /\basync\b/, /\bawait\b/ ].forEach( ( bad ) => {
				const found = typeof bad === 'string' ? code.includes( bad ) : bad.test( code );
				expect( [ FILES[ i ], String( bad ), found ] ).toEqual( [ FILES[ i ], String( bad ), false ] );
			} );
		} );
	} );

	it( 'multi-selection marks every id; Shift-click asks for a toggle', () => {
		const { root, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		bridge.setSelection( 'n_00000004', [ 'n_00000003', 'n_00000004' ] );
		expect( root.querySelectorAll( '.wee-canvas-selected' ) ).toHaveLength( 2 );
		fire( root.querySelector( 'h2' ), 'click', { shiftKey: true } );
		expect( last( events, 'select' ) ).toEqual( { source: 'wee-canvas', type: 'select', id: 'n_00000003', toggle: true } );
	} );

	it( 'shows a toolbar with the parent chain on the selected node and posts its actions', () => {
		const { doc, bridge, events } = setup();
		bridge.configure( CONFIG );
		bridge.setContent( HTML, '' );
		bridge.setSelection( 'n_00000003' );
		const bar = doc.querySelector( '.wee-ctb' );
		expect( bar ).not.toBeNull();
		expect( bar.querySelector( '.wee-ctb__label' ).textContent ).toBe( 'Heading' );
		expect( Array.from( bar.querySelectorAll( '.wee-ctb__crumb' ) ).map( ( b ) => b.textContent ) ).toEqual( [ 'Container', 'Column' ] );
		expect( bar.querySelector( '[data-wee-drag]' ).getAttribute( 'data-wee-drag' ) ).toBe( 'n_00000003' );
		fire( bar.querySelector( '[aria-label="Duplicate it"]' ), 'click' );
		expect( last( events, 'toolbar' ) ).toEqual( { source: 'wee-canvas', type: 'toolbar', action: 'duplicate', id: 'n_00000003' } );
		fire( bar.querySelector( '[data-action="add"]' ), 'click' );
		expect( last( events, 'toolbar' ).action ).toBe( 'add' );
		const before = events.length;
		fire( bar.querySelector( '.wee-ctb__crumb' ), 'click' );
		expect( events.slice( before ) ).toEqual( [ { source: 'wee-canvas', type: 'select', id: 'n_00000001' } ] );
		// A column's "+" adds a column; hover wins over the selection.
		bridge.setHover( 'n_00000002' );
		expect( doc.querySelector( '.wee-ctb [data-action="add-column"]' ) ).not.toBeNull();
		bridge.setSelection( null );
		bridge.setHover( null );
		expect( doc.querySelector( '.wee-ctb' ) ).toBeNull();
	} );

	it( 'puts an "Add element" button in empty columns', () => {
		const { root, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		const add = root.querySelector( '[data-wee-id="n_00000005"] .wee-canvas-add' );
		expect( add ).not.toBeNull();
		fire( add, 'click' );
		expect( last( events, 'toolbar' ) ).toEqual( { source: 'wee-canvas', type: 'toolbar', action: 'add-into', id: 'n_00000005' } );
		expect( last( events, 'select' ) ).toBeUndefined();
	} );

	it( 'draws the drop indicator and the not-allowed state', () => {
		const { doc, bridge } = setup();
		bridge.setContent( HTML, '' );
		bridge.setDropIndicator( { kind: 'line', orientation: 'horizontal', x: 10, y: 20, length: 300 }, true );
		const line = doc.querySelector( '.wee-drop' );
		expect( line.className ).toContain( 'wee-drop--horizontal' );
		expect( [ line.style.left, line.style.top, line.style.width ] ).toEqual( [ '10px', '18px', '300px' ] );
		bridge.setDropIndicator( { kind: 'inside', id: 'n_00000005', x: 1, y: 2, w: 3, h: 4 }, true );
		expect( line.className ).toContain( 'wee-drop--inside' );
		bridge.setDropIndicator( null, false );
		expect( doc.querySelector( '.wee-drop' ) ).toBeNull();
		expect( doc.body.className ).toContain( 'wee-canvas-drop-denied' );
	} );

	it( 'reports rects for every node', () => {
		const { bridge } = setup();
		bridge.setContent( HTML, '' );
		expect( bridge.getRects().map( ( r ) => r.id ) ).toEqual( [ 'n_00000001', 'n_00000002', 'n_00000003', 'n_00000004', 'n_00000005' ] );
	} );

	it( 'inline editing (plain): double-click edits, blur commits plain text, content updates wait', () => {
		const { root, bridge, events } = setup();
		bridge.configure( CONFIG );
		bridge.setContent( HTML, '' );
		const h2 = root.querySelector( 'h2' );
		fire( h2, 'dblclick' );
		expect( h2.getAttribute( 'contenteditable' ) ).toBe( 'true' );
		expect( last( events, 'inline' ) ).toMatchObject( { phase: 'start', id: 'n_00000003', field: 'text' } );
		// A render arriving now must not wipe the text being typed.
		bridge.setContent( HTML.replace( 'Hi there', 'Server' ), '' );
		expect( root.querySelector( 'h2' ) ).toBe( h2 );
		h2.textContent = '  New  title ';
		h2.dispatchEvent( new FocusEvent( 'blur' ) );
		expect( last( events, 'inline' ) ).toMatchObject( { phase: 'commit', id: 'n_00000003', field: 'text', value: 'New title' } );
		expect( h2.hasAttribute( 'contenteditable' ) ).toBe( false );
		// The held-back content is applied after the edit.
		expect( root.querySelector( 'h2' ).textContent ).toBe( 'Server' );
	} );

	it( 'inline editing: Escape reverts, Enter commits plain text, IME composition is left alone', () => {
		const { root, bridge, events } = setup();
		bridge.configure( CONFIG );
		bridge.setContent( HTML, '' );
		let h2 = root.querySelector( 'h2' );
		fire( h2, 'dblclick' );
		h2.textContent = 'Changed';
		keydown( h2, { key: 'Escape' } );
		expect( h2.textContent ).toBe( 'Hi there' );
		expect( last( events, 'inline' ) ).toMatchObject( { phase: 'cancel' } );

		h2 = root.querySelector( 'h2' );
		expect( bridge.editText( 'n_00000003' ) ).toBe( true );
		h2.textContent = 'Typed';
		expect( keydown( h2, { key: 'Enter', isComposing: true } ).defaultPrevented ).toBe( false );
		expect( last( events, 'inline' ).phase ).toBe( 'start' );
		keydown( h2, { key: 'Enter' } );
		expect( last( events, 'inline' ) ).toMatchObject( { phase: 'commit', value: 'Typed' } );
		expect( bridge.editText( 'n_00000005' ) ).toBe( false );
	} );

	it( 'inline editing (rich): toolbar, sanitised commit with Ctrl+Enter, keys not forwarded while editing', () => {
		const { doc, root, bridge, events } = setup();
		bridge.configure( CONFIG );
		bridge.setContent( HTML, '' );
		const p = root.querySelector( 'p' );
		fire( p, 'dblclick' );
		const bar = doc.querySelector( '.wee-rtb' );
		expect( Array.from( bar.querySelectorAll( 'button' ) ).map( ( b ) => b.getAttribute( 'data-command' ) ) ).toEqual( [ 'font', 'color', 'bold', 'italic', 'underline', 'link', 'clear' ] );
		const md = fire( bar.querySelector( '[data-command="bold"]' ), 'mousedown' );
		expect( md.defaultPrevented ).toBe( true );
		const before = events.filter( ( e ) => e.type === 'keydown' ).length;
		keydown( p, { key: 'Delete' } );
		expect( events.filter( ( e ) => e.type === 'keydown' ) ).toHaveLength( before );
		p.innerHTML = 'Hello <b>there</b><img src="x"> <span>x</span>';
		keydown( p, { key: 'Enter', ctrlKey: true } );
		expect( last( events, 'inline' ) ).toMatchObject( { phase: 'commit', id: 'n_00000004', field: 'html', value: 'Hello <b>there</b> x' } );
		expect( doc.querySelector( '.wee-rtb' ) ).toBeNull();
	} );

	it( 'typography panel: family, variant and size on the whole text, colour kept', () => {
		const { doc, frame, bridge, events } = setup();
		let range = null;
		frame.getSelection = () => ( { rangeCount: range ? 1 : 0, getRangeAt: () => range, removeAllRanges: () => {}, addRange: ( r ) => ( range = r ) } );
		frame.getComputedStyle = ( el ) => window.getComputedStyle( el );
		bridge.configure( { ...CONFIG, sanitize: ( html ) => html, fonts: [ { value: 'Georgia, serif', label: 'Georgia', group: 'Standard Fonts' } ] } );
		bridge.setContent( HTML, '' );
		const p = doc.querySelector( '#wee-canvas-root p' );
		fire( p, 'dblclick' );
		p.innerHTML = '<span style="color:#ff0000">one</span> two';
		fire( doc.querySelector( '[data-command="font"]' ), 'mousedown' );
		const panel = doc.querySelector( '.wee-rtb__font' );
		const change = ( el, value ) => {
			el.value = value;
			el.dispatchEvent( new Event( 'change' ) );
		};
		change( panel.querySelector( 'select[aria-label="Family"]' ), 'Georgia, serif' );
		change( panel.querySelector( 'select[aria-label="Variant"]' ), '700' );
		change( panel.querySelector( '[data-prop="font-size"]' ), '20' );
		change( panel.querySelector( '[data-prop="line-height"]' ), '1.4' );
		change( panel.querySelector( '[data-prop="letter-spacing"]' ), 'wide' ); // Not a length: ignored.
		const added = 'font-family:Georgia, serif;font-weight:700;font-size:20px;line-height:1.4';
		expect( p.innerHTML ).toBe( '<span style="color:#ff0000;' + added + '">one</span><span style="' + added + '"> two</span>' );
		change( panel.querySelector( 'select[aria-label="Variant"]' ), '' );
		expect( p.innerHTML ).not.toContain( 'font-weight' );
		// wee-patch-1314: applying a value leaves the focus where it was (not back in the text).
		const size = panel.querySelector( '[data-prop="font-size"]' );
		const focused = jest.spyOn( p, 'focus' );
		change( size, '20' );
		expect( focused ).not.toHaveBeenCalled();
		fire( doc.querySelector( '[data-command="font"]' ), 'mousedown' );
		expect( doc.querySelector( '.wee-rtb__font' ) ).toBeNull();
		keydown( p, { key: 'Enter', ctrlKey: true } );
		expect( last( events, 'inline' ).value ).toContain( 'font-size:20px' );
	} );

	it( 'a later configure keeps what was configured before', () => {
		const sent = [];
		const frame = {};
		const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: { location: { origin: ORIGIN }, addEventListener: () => {}, removeEventListener: () => {} }, onEvent: () => {} } );
		bridge.configure( { labels: { heading: 'Heading' } } );
		frame.weeCanvas = { configure: ( o ) => sent.push( Object.keys( o ).sort() ) };
		bridge.configure( { fonts: [] } );
		expect( sent.pop() ).toEqual( [ 'fonts', 'labels' ] );
	} );

	it( 'colour swatch follows the selected text', () => {
		const { doc, frame, bridge } = setup();
		let range = null;
		frame.getSelection = () => ( { rangeCount: range ? 1 : 0, getRangeAt: () => range, removeAllRanges: () => {}, addRange: () => {} } );
		frame.getComputedStyle = ( el ) => window.getComputedStyle( el );
		bridge.configure( CONFIG );
		bridge.setContent( HTML, '' );
		const p = doc.querySelector( '#wee-canvas-root p' );
		fire( p, 'dblclick' );
		p.innerHTML = '<span style="color:#ff0000">one </span><span style="color:#0000ff">two</span>';
		const dot = doc.querySelector( '.wee-rtb__swatch' );
		const select = ( node, from, to ) => {
			range = doc.createRange();
			range.setStart( node, from );
			range.setEnd( p.lastChild.firstChild, to );
			fire( doc, 'selectionchange' );
		};
		select( p.firstChild.firstChild, 0, 1 );
		expect( dot.style.backgroundColor ).toBe( 'rgb(255, 0, 0)' );
		// Starting at the very end of the first text means the second one is selected.
		select( p.firstChild.firstChild, 4, 3 );
		expect( dot.style.backgroundColor ).toBe( 'rgb(0, 0, 255)' );
	} );

	it( 'drag handle: threshold, dragstart/dragmove/dragend', () => {
		const { doc, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		bridge.setSelection( 'n_00000003' );
		const handle = doc.querySelector( '[data-wee-drag]' );
		fire( handle, 'pointerdown', { clientX: 10, clientY: 10 } );
		fire( doc, 'pointermove', { clientX: 11, clientY: 11 } );
		expect( last( events, 'dragstart' ) ).toBeUndefined();
		fire( doc, 'pointermove', { clientX: 40, clientY: 60 } );
		expect( last( events, 'dragstart' ) ).toEqual( { source: 'wee-canvas', type: 'dragstart', id: 'n_00000003', x: 10, y: 10 } );
		expect( last( events, 'dragmove' ) ).toEqual( { source: 'wee-canvas', type: 'dragmove', x: 40, y: 60 } );
		fire( doc, 'pointerup', { clientX: 42, clientY: 61 } );
		expect( last( events, 'dragend' ) ).toEqual( { source: 'wee-canvas', type: 'dragend', x: 42, y: 61, cancelled: false } );
		// Escape cancels.
		fire( handle, 'pointerdown', { clientX: 10, clientY: 10 } );
		fire( doc, 'pointermove', { clientX: 60, clientY: 60 } );
		keydown( doc.body, { key: 'Escape' } );
		expect( last( events, 'dragend' ).cancelled ).toBe( true );
	} );

	it( 'column resize: handle on the selected column, deltaFraction of the row width, preview', () => {
		const { doc, root, bridge, events } = setup();
		bridge.setContent( HTML, '' );
		root.querySelector( '.wee-container' ).getBoundingClientRect = () => ( { left: 0, top: 0, width: 1000, height: 100, right: 1000, bottom: 100 } );
		bridge.setSelection( 'n_00000002' );
		const handle = doc.querySelector( '[data-wee-resize]' );
		expect( handle.getAttribute( 'data-wee-resize' ) ).toBe( 'n_00000002' );
		fire( handle, 'pointerdown', { clientX: 500 } );
		fire( doc, 'pointermove', { clientX: 650 } );
		expect( last( events, 'resize' ) ).toEqual( { source: 'wee-canvas', type: 'resize', phase: 'move', id: 'n_00000002', deltaFraction: 0.15 } );
		bridge.setResizePreview( { widths: { n_00000002: '2_3', n_00000005: '1_3' }, label: '2/3 | 1/3', anchor: 'n_00000002' } );
		expect( root.querySelector( '[data-wee-id="n_00000002"]' ).style.flex ).toContain( '0 0' );
		expect( doc.querySelector( '.wee-resize-tip' ).textContent ).toBe( '2/3 | 1/3' );
		fire( doc, 'pointerup', { clientX: 700 } );
		expect( last( events, 'resize' ) ).toMatchObject( { phase: 'end', deltaFraction: 0.2 } );
		bridge.setResizePreview( null );
		expect( root.querySelector( '[data-wee-id="n_00000002"]' ).style.flex ).toBe( '' );
		expect( doc.querySelector( '.wee-resize-tip' ) ).toBeNull();
	} );

	it( 'forwards Alt+arrows and Backspace; Enter edits the selected text', () => {
		const { doc, root, bridge, events } = setup();
		bridge.configure( CONFIG );
		bridge.setContent( HTML, '' );
		events.length = 0;
		expect( keydown( doc.body, { key: 'ArrowUp', altKey: true } ).defaultPrevented ).toBe( true );
		keydown( doc.body, { key: 'Backspace' } );
		// No clipboard configured: Cmd+V keeps the browser default and is not forwarded.
		expect( keydown( doc.body, { key: 'v', metaKey: true } ).defaultPrevented ).toBe( false );
		expect( keydown( doc.body, { key: 'ArrowUp' } ).defaultPrevented ).toBe( false );
		expect( events.map( ( e ) => [ e.key, e.altKey ] ) ).toEqual( [ [ 'ArrowUp', true ], [ 'Backspace', false ] ] );
		bridge.setSelection( 'n_00000003' );
		expect( keydown( doc.body, { key: 'Enter' } ).defaultPrevented ).toBe( true );
		expect( root.querySelector( 'h2' ).getAttribute( 'contenteditable' ) ).toBe( 'true' );
	} );

	it( 'runs Ctrl/Cmd+C / X / V through the editor clipboard from the keydown (P5, Safari-safe)', () => {
		const { doc, bridge, events } = setup();
		const keys = [];
		bridge.configure( { clipboard: { handleKey: ( e, w ) => keys.push( [ e.key, !! w ] ) && e.key !== 'v' } } );
		events.length = 0;
		expect( keydown( doc.body, { key: 'c', metaKey: true } ).defaultPrevented ).toBe( true );
		expect( keydown( doc.body, { key: 'x', ctrlKey: true } ).defaultPrevented ).toBe( true );
		// Not handled (empty memory): the browser default stays, so its paste event can come.
		expect( keydown( doc.body, { key: 'v', ctrlKey: true } ).defaultPrevented ).toBe( false );
		expect( keys ).toEqual( [ [ 'c', true ], [ 'x', true ], [ 'v', true ] ] );
		// Clipboard keys are never forwarded as messages (no double handling).
		expect( events.filter( ( e ) => e.type === 'keydown' ) ).toEqual( [] );
	} );

	it( 'hands copy/cut/paste events to the editor clipboard', () => {
		const { doc, bridge } = setup();
		const seen = [];
		bridge.configure( { clipboard: { handleEvent: ( e ) => seen.push( e.type ) } } );
		[ 'copy', 'cut', 'paste' ].forEach( ( t ) => doc.dispatchEvent( new Event( t, { bubbles: true, cancelable: true } ) ) );
		expect( seen ).toEqual( [ 'copy', 'cut', 'paste' ] );
	} );
} );
