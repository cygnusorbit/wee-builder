/**
 * P4a plain scripts: the canvas toolbar placement (assets/canvas-overlay.js)
 * and the Counter element script (assets/counter.js), both plain ES5 run in
 * their own document with a fake window.
 */
import fs from 'fs';
import path from 'path';
import { createCanvasBridge } from './CanvasBridge';

const read = ( f ) => fs.readFileSync( path.resolve( __dirname, '../../../assets/' + f ), 'utf8' );
const ORIGIN = 'http://localhost:8860';

const es5 = ( src ) => {
	const code = src.replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /\/\/[^\n]*/g, '' );
	return [ '=>', '`', /\blet\s/, /\bconst\s/, /\bclass\s/, '...', /\basync\b/, /\bawait\b/ ].filter( ( bad ) =>
		typeof bad === 'string' ? code.includes( bad ) : bad.test( code )
	);
};

function canvas( innerHeight ) {
	const doc = document.implementation.createHTMLDocument( 'canvas' );
	const root = doc.createElement( 'div' );
	root.id = 'wee-canvas-root';
	doc.body.appendChild( root );
	const listeners = [];
	const host = {
		location: { origin: ORIGIN },
		addEventListener: ( type, fn ) => type === 'message' && listeners.push( fn ),
		removeEventListener: () => {},
	};
	const frame = {
		innerHeight,
		location: { origin: ORIGIN, protocol: 'http:', host: 'localhost:8860' },
		parent: { postMessage: ( data, origin ) => listeners.slice().forEach( ( fn ) => fn( { data: JSON.parse( JSON.stringify( data ) ), origin, source: frame } ) ) },
	};
	const bridge = createCanvasBridge( { getWindow: () => frame, hostWindow: host, onEvent: () => {} } );
	[ 'canvas.js', 'canvas-overlay.js' ].forEach( ( f ) => {
		// eslint-disable-next-line no-new-func
		new Function( 'window', 'document', read( f ) )( frame, doc );
	} );
	return { doc, frame, bridge };
}

describe( 'canvas toolbar placement (P5: above or inside, never below)', () => {
	it( 'is plain ES5', () => {
		expect( es5( read( 'canvas-overlay.js' ) ) ).toEqual( [] );
	} );

	it( 'goes above, or inside the node top edge (never below it)', () => {
		const { frame } = canvas( 800 );
		const place = frame.weeCanvasCore.toolbarPlacement;
		const vp = { width: 1200, height: 800 };
		const bar = { height: 24, width: 200 };
		expect( place( { top: 100, bottom: 200, left: 10, right: 500 }, bar, vp ) ).toEqual( { top: 76, left: 10, mode: 'above', compact: false, maxWidth: null } );
		expect( place( { top: 24, bottom: 200, left: 0, right: 500 }, bar, vp ) ).toEqual( { top: 0, left: 0, mode: 'above', compact: false, maxWidth: null } );
		// The first element at the very top: inside its own top edge, not over the next element.
		expect( place( { top: 0, bottom: 60, left: 0, right: 500 }, bar, vp ) ).toEqual( { top: 0, left: 0, mode: 'inside', compact: false, maxWidth: 500 } );
		expect( place( { top: 10, bottom: 60, left: 0, right: 500 }, bar, vp ) ).toEqual( { top: 10, left: 0, mode: 'inside', compact: false, maxWidth: 500 } );
		// Taller than the viewport, or scrolled partly out: inside the visible part.
		expect( place( { top: -300, bottom: 1200, left: 0, right: 500 }, bar, vp ).top ).toBe( 0 );
		expect( place( { top: -300, bottom: 10, left: 0, right: 500 }, bar, vp ).top ).toBe( -14 );
		// Narrow node: the bar is no wider than the node (min 96px), labels shrink.
		expect( place( { top: 0, bottom: 60, left: 600, right: 700 }, bar, vp ).maxWidth ).toBe( 100 );
		expect( place( { top: 0, bottom: 60, left: 600, right: 640 }, bar, vp ).maxWidth ).toBe( 96 );
		// Lower than the bar (a short divider at the top): a compact 16px bar inside it.
		expect( place( { top: 0, bottom: 20, left: 0, right: 500 }, bar, vp ) ).toEqual( { top: 0, left: 0, mode: 'inside', compact: true, maxWidth: 500 } );
		// Kept inside the viewport horizontally.
		expect( place( { top: 100, bottom: 200, left: 1100, right: 1190 }, bar, vp ).left ).toBe( 1000 );
		// Old call style (height only) still works.
		expect( place( { top: 100, bottom: 200 }, 24, 800 ).mode ).toBe( 'above' );
	} );

	it( 'never covers the next sibling for any node at the top of the canvas', () => {
		const { frame } = canvas( 800 );
		const place = frame.weeCanvasCore.toolbarPlacement;
		for ( let top = -50; top < 40; top += 3 ) {
			for ( let height = 16; height < 120; height += 7 ) {
				const at = place( { top, bottom: top + height, left: 0, right: 300 }, { height: 24, width: 150 }, { width: 800, height: 800 } );
				const h = at.compact ? 16 : 24;
				if ( at.mode === 'inside' ) {
					expect( at.top + h ).toBeLessThanOrEqual( top + height );
				} else {
					expect( at.top + h ).toBeLessThanOrEqual( top );
				}
			}
		}
	} );

	it( 'shows the toolbar inside a node at the top of the canvas', () => {
		const { doc, bridge } = canvas( 800 );
		bridge.ready();
		bridge.setContent( '<h2 class="wee-heading" data-wee-id="n_00000001" data-wee-type="heading">Top</h2>', '' );
		const node = doc.querySelector( '[data-wee-id="n_00000001"]' );
		node.getBoundingClientRect = () => ( { top: 0, bottom: 48, left: 0, right: 500, width: 500, height: 48 } );
		bridge.setSelection( 'n_00000001' );
		const bar = doc.querySelector( '.wee-ctb' );
		expect( bar ).not.toBeNull();
		expect( bar.className ).toContain( 'wee-ctb--inside' );
		expect( bar.className ).not.toContain( 'wee-ctb--below' );
		expect( bar.style.top ).toBe( '0px' );
		expect( bar.style.maxWidth ).toBe( '500px' );

		node.getBoundingClientRect = () => ( { top: 200, bottom: 248, left: 0, right: 500, width: 500, height: 48 } );
		bridge.setSelection( null );
		bridge.setSelection( 'n_00000001' );
		const again = doc.querySelector( '.wee-ctb' );
		expect( again.className ).toContain( 'wee-ctb--above' );
		expect( again.className ).not.toContain( 'wee-ctb--inside' );
		expect( again.style.maxWidth ).toBe( '' );
	} );
} );

describe( 'counter script', () => {
	const SRC = read( 'counter.js' );

	function page( { io = true, raf = true, reduced = false } = {} ) {
		const doc = document.implementation.createHTMLDocument( 'page' );
		doc.body.innerHTML =
			'<span class="wee-counter__number" data-wee-counter-start="0" data-wee-counter-end="100" data-wee-counter-duration="1000">100</span>' +
			'<span class="wee-counter__number" data-wee-counter-start="5" data-wee-counter-end="5" data-wee-counter-duration="1000">5</span>';
		const frames = [];
		const observed = [];
		let callback = null;
		const win = {
			matchMedia: ( q ) => ( { matches: reduced && q.includes( 'reduce' ) } ),
			requestAnimationFrame: raf ? ( fn ) => frames.push( fn ) : undefined,
			IntersectionObserver: io
				? function ( cb ) {
					callback = cb;
					this.observe = ( el ) => observed.push( el );
					this.unobserve = ( el ) => observed.splice( observed.indexOf( el ), 1 );
				}
				: undefined,
		};
		// eslint-disable-next-line no-new-func
		new Function( 'window', 'document', SRC )( win, doc );
		// A document made by createHTMLDocument may still be "loading" in jsdom.
		if ( doc.readyState === 'loading' ) {
			doc.dispatchEvent( new Event( 'DOMContentLoaded' ) );
		}
		const nums = doc.querySelectorAll( '.wee-counter__number' );
		return { doc, win, frames, observed, nums, see: ( el ) => callback( [ { isIntersecting: true, target: el } ] ) };
	}

	it( 'is plain ES5', () => {
		expect( es5( SRC ) ).toEqual( [] );
	} );

	it( 'counts up when scrolled into view and ends on the end value', () => {
		const p = page();
		expect( p.observed ).toHaveLength( 2 );
		expect( p.nums[ 0 ].textContent ).toBe( '100' );
		p.see( p.nums[ 0 ] );
		expect( p.nums[ 0 ].textContent ).toBe( '0' );
		p.frames.shift()( 1000 );
		p.frames.shift()( 1500 );
		const mid = Number( p.nums[ 0 ].textContent );
		expect( mid ).toBeGreaterThan( 50 );
		expect( mid ).toBeLessThan( 100 );
		p.frames.shift()( 2000 );
		expect( p.nums[ 0 ].textContent ).toBe( '100' );
		expect( p.frames ).toHaveLength( 0 );
		expect( p.observed ).toHaveLength( 1 );
		// Same start and end: nothing to animate.
		p.see( p.nums[ 1 ] );
		expect( p.nums[ 1 ].textContent ).toBe( '5' );
		expect( p.win.weeCounter.ease( 1 ) ).toBe( 1 );
	} );

	it( 'keeps the printed end value without IntersectionObserver or with reduced motion', () => {
		const a = page( { io: false } );
		expect( a.nums[ 0 ].textContent ).toBe( '100' );
		const b = page( { reduced: true } );
		expect( b.observed ).toHaveLength( 0 );
		expect( b.nums[ 0 ].textContent ).toBe( '100' );
		const c = page( { raf: false } );
		expect( c.observed ).toHaveLength( 0 );
	} );
} );

describe( 'counter script: separator and live rate', () => {
	const SRC = read( 'counter.js' );

	it( 'formats with commas and keeps ticking at data-wee-counter-rate per second', () => {
		const doc = document.implementation.createHTMLDocument( 'page' );
		doc.body.innerHTML =
			'<span class="wee-counter__number" data-wee-counter-start="35018537135" data-wee-counter-end="35018537135" data-wee-counter-duration="0" data-wee-counter-rate="200" data-wee-counter-sep="1">35,018,537,135</span>';
		let seen = null;
		let tick = null;
		const win = {
			matchMedia: () => ( { matches: false } ),
			requestAnimationFrame: () => 0,
			setInterval: ( fn ) => {
				tick = fn;
				return 1;
			},
			IntersectionObserver: function ( cb ) {
				seen = cb;
				this.observe = () => {};
				this.unobserve = () => {};
			},
		};
		const now = jest.spyOn( Date, 'now' );
		now.mockReturnValue( 1000 );
		// eslint-disable-next-line no-new-func
		new Function( 'window', 'document', SRC )( win, doc );
		if ( doc.readyState === 'loading' ) {
			doc.dispatchEvent( new Event( 'DOMContentLoaded' ) );
		}
		const el = doc.querySelector( '.wee-counter__number' );
		seen( [ { isIntersecting: true, target: el } ] );
		expect( el.textContent ).toBe( '35,018,537,135' );
		expect( tick ).not.toBeNull();
		now.mockReturnValue( 3000 ); // two seconds later: +400
		tick();
		expect( el.textContent ).toBe( '35,018,537,535' );
		now.mockRestore();
	} );
} );
