/**
 * P5: the rich text Link button asks the editor (own dialog) instead of
 * window.prompt; the canvas keeps editing until applyLink() answers.
 * Plain ES5 canvas scripts in their own document, driven through a real
 * CanvasBridge (as canvasExtensions.test.js).
 */
import fs from 'fs';
import path from 'path';
import { createCanvasBridge } from './CanvasBridge';

const read = ( f ) => fs.readFileSync( path.resolve( __dirname, '../../../assets/' + f ), 'utf8' );
const SOURCES = [ 'canvas.js', 'canvas-overlay.js', 'canvas-inline.js', 'canvas-drag.js' ].map( read );
const ORIGIN = 'http://localhost:8860';

function setup() {
	const doc = document.implementation.createHTMLDocument( 'canvas' );
	const root = doc.createElement( 'div' );
	root.id = 'wee-canvas-root';
	doc.body.appendChild( root );
	const listeners = [];
	const events = [];
	// A minimal Selection (jsdom has none for a document without a window).
	const ranges = [];
	const selection = {
		get rangeCount() {
			return ranges.length;
		},
		getRangeAt: ( i ) => ranges[ i ],
		removeAllRanges: () => ranges.splice( 0, ranges.length ),
		addRange: ( r ) => ranges.push( r ),
		toString: () => ( ranges[ 0 ] ? ranges[ 0 ].toString() : '' ),
	};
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
		getSelection: () => selection,
		prompt: jest.fn( () => 'https://evil.example/' ),
	};
	const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: host, onEvent: ( d ) => events.push( d ) } );
	SOURCES.forEach( ( src ) => {
		// eslint-disable-next-line no-new-func
		new Function( 'window', 'document', src )( frame, doc );
	} );
	bridge.configure( {
		editable: { text: { field: 'html', mode: 'rich' } },
		sanitize: ( html ) => html,
	} );
	return { doc, root, frame, bridge, events, selection };
}

const HTML =
	'<div class="wee-container" data-wee-id="n_00000001" data-wee-type="container">' +
	'<div class="wee-column" data-wee-id="n_00000002" data-wee-type="column">' +
	'<p class="wee-text" data-wee-id="n_00000004" data-wee-type="text">Read <a href="/old">the docs</a> now</p>' +
	'</div></div>';

const mousedown = ( el ) => {
	const e = new MouseEvent( 'mousedown', { bubbles: true, cancelable: true } );
	el.dispatchEvent( e );
	return e;
};
const last = ( events, type ) => [ ...events ].reverse().find( ( e ) => e.type === type );

function startEditing( ctx ) {
	ctx.bridge.setContent( HTML, '' );
	const p = ctx.root.querySelector( 'p' );
	ctx.root.querySelector( 'p' ).dispatchEvent( new MouseEvent( 'dblclick', { bubbles: true, cancelable: true } ) );
	return p;
}

function caretIn( ctx, node, offset ) {
	const r = ctx.doc.createRange();
	r.setStart( node, offset );
	r.collapse( true );
	ctx.selection.removeAllRanges();
	ctx.selection.addRange( r );
}

describe( 'rich text link (P5): own dialog, no window.prompt', () => {
	it( 'the Link button posts a link request with the link at the caret and keeps editing through blur', () => {
		const ctx = setup();
		const p = startEditing( ctx );
		caretIn( ctx, p.querySelector( 'a' ).firstChild, 3 );
		const md = mousedown( ctx.doc.querySelector( '[data-command="link"]' ) );
		expect( md.defaultPrevented ).toBe( true );
		expect( ctx.frame.prompt ).not.toHaveBeenCalled();
		expect( last( ctx.events, 'inline' ) ).toEqual( {
			source: 'wee-canvas',
			type: 'inline',
			phase: 'link',
			id: 'n_00000004',
			field: 'html',
			href: '/old',
			newTab: false,
			hasLink: true,
		} );
		// The dialog takes the focus: no commit.
		p.dispatchEvent( new FocusEvent( 'blur' ) );
		expect( last( ctx.events, 'inline' ).phase ).toBe( 'link' );
		expect( p.getAttribute( 'contenteditable' ) ).toBe( 'true' );
	} );

	it( 'applyLink edits the existing link (new tab adds noopener noreferrer) and blur commits again afterwards', () => {
		const ctx = setup();
		const p = startEditing( ctx );
		caretIn( ctx, p.querySelector( 'a' ).firstChild, 2 );
		mousedown( ctx.doc.querySelector( '[data-command="link"]' ) );
		expect( ctx.bridge.applyLink( { href: 'https://example.com/docs', newTab: true } ) ).toBe( true );
		const a = p.querySelector( 'a' );
		expect( a.getAttribute( 'href' ) ).toBe( 'https://example.com/docs' );
		expect( a.getAttribute( 'target' ) ).toBe( '_blank' );
		expect( a.getAttribute( 'rel' ) ).toBe( 'noopener noreferrer' );
		// Answered: a second answer does nothing.
		expect( ctx.bridge.applyLink( null ) ).toBe( false );
		p.dispatchEvent( new FocusEvent( 'blur' ) );
		expect( last( ctx.events, 'inline' ) ).toMatchObject( { phase: 'commit', id: 'n_00000004' } );
		expect( last( ctx.events, 'inline' ).value ).toContain( 'href="https://example.com/docs"' );
	} );

	it( 'Remove link unwraps the text; Cancel changes nothing', () => {
		const ctx = setup();
		const p = startEditing( ctx );
		caretIn( ctx, p.querySelector( 'a' ).firstChild, 1 );
		mousedown( ctx.doc.querySelector( '[data-command="link"]' ) );
		expect( ctx.bridge.applyLink( null ) ).toBe( true );
		expect( p.querySelector( 'a' ) ).not.toBeNull();
		mousedown( ctx.doc.querySelector( '[data-command="link"]' ) );
		expect( ctx.bridge.applyLink( { remove: true } ) ).toBe( true );
		expect( p.querySelector( 'a' ) ).toBeNull();
		expect( p.textContent ).toBe( 'Read the docs now' );
	} );

	it( 'with nothing selected and no link, the address is inserted as linked text at the caret', () => {
		const ctx = setup();
		const p = startEditing( ctx );
		caretIn( ctx, p.lastChild, 1 );
		mousedown( ctx.doc.querySelector( '[data-command="link"]' ) );
		expect( last( ctx.events, 'inline' ) ).toMatchObject( { phase: 'link', href: '', hasLink: false } );
		ctx.bridge.applyLink( { href: 'mailto:a@b.c', newTab: false } );
		const links = p.querySelectorAll( 'a' );
		expect( links ).toHaveLength( 2 );
		expect( links[ 1 ].getAttribute( 'href' ) ).toBe( 'mailto:a@b.c' );
		expect( links[ 1 ].textContent ).toBe( 'mailto:a@b.c' );
		expect( links[ 1 ].hasAttribute( 'target' ) ).toBe( false );
	} );

	it( 'the canvas scripts never call window.prompt', () => {
		SOURCES.forEach( ( src ) => expect( src ).not.toMatch( /\bprompt\s*\(/ ) );
	} );
} );
