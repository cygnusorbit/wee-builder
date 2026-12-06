/**
 * Gap fix: Tabs, Accordion and Nav Menu run inside the editor canvas
 * (assets/canvas-widgets.js with tabs.js, accordion.js and nav-menu.js), and
 * keep their state when the canvas replaces its content.
 */
import fs from 'fs';
import path from 'path';

const read = ( f ) => fs.readFileSync( path.resolve( __dirname, '../../../assets/' + f ), 'utf8' );
const FILES = [ 'canvas.js', 'canvas-widgets.js', 'tabs.js', 'accordion.js', 'nav-menu.js' ];
const ORIGIN = 'http://localhost:8860';

function setup() {
	const doc = document.implementation.createHTMLDocument( 'canvas' );
	const root = doc.createElement( 'div' );
	root.id = 'wee-canvas-root';
	doc.body.appendChild( root );
	const posted = [];
	const frame = {
		location: { origin: ORIGIN, protocol: 'http:', host: 'localhost:8860' },
		parent: { postMessage: ( data ) => posted.push( JSON.parse( JSON.stringify( data ) ) ) },
	};
	FILES.forEach( ( f ) => {
		// eslint-disable-next-line no-new-func
		new Function( 'window', 'document', read( f ) )( frame, doc );
	} );
	return { doc, root, frame, posted };
}

const TABS =
	'<div class="wee-tabs wee-tabs--horizontal" data-wee-tabs data-wee-id="n_0000a001" data-wee-type="tabs">' +
	'<div class="wee-tabs__list" role="tablist" aria-orientation="horizontal">' +
	[ 0, 1, 2 ].map( ( i ) => '<button type="button" role="tab" id="t' + i + '" aria-controls="p' + i + '" aria-selected="' + ( i === 0 ) + '" tabindex="' + ( i === 0 ? 0 : -1 ) + '">T' + i + '</button>' ).join( '' ) +
	'</div>' +
	[ 0, 1, 2 ].map( ( i ) => '<div role="tabpanel" id="p' + i + '"' + ( i ? ' hidden' : '' ) + '>P' + i + '</div>' ).join( '' ) +
	'</div>';

const ACCORDION =
	'<div class="wee-accordion" data-wee-accordion-single data-wee-id="n_0000a002" data-wee-type="accordion">' +
	[ 0, 1, 2 ].map( ( i ) => '<details class="wee-accordion__item"' + ( i === 0 ? ' open' : '' ) + '><summary class="wee-accordion__title"><span class="wee-accordion__label">S' + i + '</span></summary><div>B' + i + '</div></details>' ).join( '' ) +
	'</div>';

const NAV =
	'<nav class="wee-nav-menu wee-nav-menu--horizontal" data-wee-nav-menu data-wee-id="n_0000a003" data-wee-type="nav-menu">' +
	'<button type="button" class="wee-nav-menu__toggle" aria-expanded="false" aria-controls="m">Menu</button>' +
	'<ul id="m" class="wee-nav-menu__list"><li><a href="#">One</a></li></ul></nav>';

const click = ( el ) => el.dispatchEvent( new MouseEvent( 'click', { bubbles: true, cancelable: true } ) );
const selected = ( root ) => [ 0, 1, 2 ].map( ( i ) => root.querySelector( '#t' + i ).getAttribute( 'aria-selected' ) );
const hiddenPanels = ( root ) => [ 0, 1, 2 ].map( ( i ) => root.querySelector( '#p' + i ).hidden );
const open = ( root ) => Array.from( root.querySelectorAll( 'details' ) ).map( ( d ) => d.open );

describe( 'canvas widgets: source and wiring', () => {
	it( 'canvas-widgets.js is plain ES5', () => {
		const code = read( 'canvas-widgets.js' ).replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /\/\/[^\n]*/g, '' );
		[ '=>', '`', /\blet\s/, /\bconst\s/, /\bclass\s/, '...', /\basync\b/, /\bawait\b/, ':scope' ].forEach( ( bad ) => {
			expect( typeof bad === 'string' ? code.includes( bad ) : bad.test( code ) ).toBe( false );
		} );
	} );

	it( 'the canvas core announces content swaps', () => {
		expect( read( 'canvas.js' ) ).toContain( "emit( 'beforecontent' )" );
	} );
} );

describe( 'canvas widgets: Tabs', () => {
	it( 'a click on a tab shows its panel and still selects the element', () => {
		const { root, frame, posted } = setup();
		frame.weeCanvas.setContent( TABS );
		click( root.querySelector( '#t2' ) );
		expect( selected( root ) ).toEqual( [ 'false', 'false', 'true' ] );
		expect( hiddenPanels( root ) ).toEqual( [ true, true, false ] );
		expect( posted.filter( ( m ) => m.type === 'select' ).pop().id ).toBe( 'n_0000a001' );
	} );

	it( 'keeps the selected tab when the content is replaced', () => {
		const { root, frame } = setup();
		frame.weeCanvas.setContent( TABS );
		click( root.querySelector( '#t1' ) );
		frame.weeCanvas.setContent( TABS );
		expect( selected( root ) ).toEqual( [ 'false', 'true', 'false' ] );
		expect( hiddenPanels( root ) ).toEqual( [ true, false, true ] );
		click( root.querySelector( '#t0' ) ); // the new markup works too
		expect( selected( root ) ).toEqual( [ 'true', 'false', 'false' ] );
	} );
} );

describe( 'canvas widgets: Accordion', () => {
	it( 'a click on a summary opens and closes its item', () => {
		const { root, frame } = setup();
		frame.weeCanvas.setContent( ACCORDION );
		expect( open( root ) ).toEqual( [ true, false, false ] );
		click( root.querySelectorAll( 'summary' )[ 1 ] );
		expect( root.querySelectorAll( 'details' )[ 1 ].open ).toBe( true );
		click( root.querySelectorAll( 'summary' )[ 1 ].firstChild ); // the label inside the summary
		expect( root.querySelectorAll( 'details' )[ 1 ].open ).toBe( false );
	} );

	it( 'keeps the open items when the content is replaced', () => {
		const { root, frame } = setup();
		frame.weeCanvas.setContent( ACCORDION );
		click( root.querySelectorAll( 'summary' )[ 0 ] ); // close the first
		click( root.querySelectorAll( 'summary' )[ 2 ] ); // open the third
		const before = open( root );
		frame.weeCanvas.setContent( ACCORDION );
		expect( open( root ) ).toEqual( before );
	} );
} );

describe( 'canvas widgets: Nav Menu', () => {
	it( 'the menu button toggles, a click outside closes, state survives a re-render', () => {
		const { doc, root, frame } = setup();
		frame.weeCanvas.setContent( NAV + '<p id="x">outside</p>' );
		const nav = () => root.querySelector( 'nav' );
		click( root.querySelector( '.wee-nav-menu__toggle' ) );
		expect( nav().className ).toContain( 'is-open' );
		expect( root.querySelector( '.wee-nav-menu__toggle' ).getAttribute( 'aria-expanded' ) ).toBe( 'true' );

		frame.weeCanvas.setContent( NAV + '<p id="x">outside</p>' );
		expect( nav().className ).toContain( 'is-open' );

		click( doc.getElementById( 'x' ) );
		expect( nav().className ).not.toContain( 'is-open' );
	} );

	it( 'binds one outside-click listener, not one per render', () => {
		const { doc, root, frame } = setup();
		frame.weeCanvas.setContent( NAV ); // binds the one listener
		const add = jest.spyOn( doc, 'addEventListener' );
		for ( let i = 0; i < 5; i++ ) {
			frame.weeCanvas.setContent( NAV );
		}
		expect( add.mock.calls.filter( ( c ) => c[ 0 ] === 'click' ).length ).toBe( 0 );
		expect( root.querySelectorAll( 'nav' ).length ).toBe( 1 );
	} );
} );
