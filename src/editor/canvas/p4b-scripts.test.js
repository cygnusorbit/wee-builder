/**
 * P4b front-end element scripts (plain ES5, no build): assets/tabs.js
 * (WAI-ARIA tabs with arrow keys), assets/accordion.js (only one open) and
 * assets/nav-menu.js (mobile toggle), run against the server's markup.
 */
import fs from 'fs';
import path from 'path';

const read = ( f ) => fs.readFileSync( path.resolve( __dirname, '../../../assets/' + f ), 'utf8' );

const es5 = ( src ) => {
	const code = src.replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /\/\/[^\n]*/g, '' );
	return [ '=>', '`', /\blet\s/, /\bconst\s/, /\bclass\s/, '...', /\basync\b/, /\bawait\b/ ].filter( ( bad ) =>
		typeof bad === 'string' ? code.includes( bad ) : bad.test( code )
	);
};

/** Load a script against the test document (readyState complete: it inits at once). */
function load( file, html ) {
	const doc = document;
	doc.body.innerHTML = html;
	const win = {};
	// eslint-disable-next-line no-new-func
	new Function( 'window', 'document', read( file ) )( win, doc );
	return { doc, win };
}

const keydown = ( el, k ) => {
	const e = new KeyboardEvent( 'keydown', { key: k, bubbles: true, cancelable: true } );
	el.dispatchEvent( e );
	return e;
};

const TABS = ( orientation ) =>
	'<div class="wee-tabs" data-wee-tabs><div class="wee-tabs__list" role="tablist" aria-orientation="' + orientation + '">' +
	[ 0, 1, 2 ].map( ( i ) => '<button type="button" role="tab" id="t' + i + '" aria-controls="p' + i + '" aria-selected="' + ( i === 0 ) + '" tabindex="' + ( i === 0 ? 0 : -1 ) + '">T' + i + '</button>' ).join( '' ) +
	'</div>' +
	[ 0, 1, 2 ].map( ( i ) => '<div role="tabpanel" id="p' + i + '" aria-labelledby="t' + i + '"' + ( i ? ' hidden' : '' ) + '>P' + i + '</div>' ).join( '' ) +
	'</div>';

const state = ( doc ) => [ 0, 1, 2 ].map( ( i ) => [ doc.getElementById( 't' + i ).getAttribute( 'aria-selected' ), doc.getElementById( 't' + i ).getAttribute( 'tabindex' ), doc.getElementById( 'p' + i ).hidden ] );

describe( 'assets/tabs.js', () => {
	it( 'is plain ES5', () => {
		expect( es5( read( 'tabs.js' ) ) ).toEqual( [] );
	} );

	it( 'click selects a tab and shows only its panel', () => {
		const { doc } = load( 'tabs.js', TABS( 'horizontal' ) );
		doc.getElementById( 't2' ).click();
		expect( state( doc ) ).toEqual( [ [ 'false', '-1', true ], [ 'false', '-1', true ], [ 'true', '0', false ] ] );
	} );

	it( 'arrow keys follow the orientation, wrap, Home/End', () => {
		const { doc } = load( 'tabs.js', TABS( 'horizontal' ) );
		const t = ( i ) => doc.getElementById( 't' + i );
		expect( keydown( t( 0 ), 'ArrowRight' ).defaultPrevented ).toBe( true );
		expect( doc.activeElement ).toBe( t( 1 ) );
		expect( state( doc )[ 1 ] ).toEqual( [ 'true', '0', false ] );
		keydown( t( 1 ), 'ArrowLeft' );
		keydown( t( 0 ), 'ArrowLeft' );
		expect( doc.activeElement ).toBe( t( 2 ) );
		keydown( t( 2 ), 'Home' );
		expect( doc.activeElement ).toBe( t( 0 ) );
		keydown( t( 0 ), 'End' );
		expect( doc.activeElement ).toBe( t( 2 ) );
		expect( keydown( t( 2 ), 'ArrowDown' ).defaultPrevented ).toBe( false );

		const v = load( 'tabs.js', TABS( 'vertical' ) ).doc;
		keydown( v.getElementById( 't0' ), 'ArrowDown' );
		expect( v.activeElement ).toBe( v.getElementById( 't1' ) );
		expect( keydown( v.getElementById( 't1' ), 'ArrowRight' ).defaultPrevented ).toBe( false );
	} );

	it( 'binds once (init twice is harmless)', () => {
		const { doc, win } = load( 'tabs.js', TABS( 'horizontal' ) );
		win.weeTabs.init( doc );
		keydown( doc.getElementById( 't0' ), 'ArrowRight' );
		expect( doc.activeElement ).toBe( doc.getElementById( 't1' ) );
	} );
} );

describe( 'assets/accordion.js', () => {
	const html = ( single ) =>
		'<div class="wee-accordion" data-wee-accordion' + ( single ? ' data-wee-accordion-single="1"' : '' ) + '>' +
		'<details id="a" open><summary>A</summary>a</details><details id="b"><summary>B</summary>b</details><details id="c"><summary>C</summary>c</details></div>';

	const open = ( doc, id ) => {
		const d = doc.getElementById( id );
		d.open = true;
		d.dispatchEvent( new Event( 'toggle' ) );
	};

	it( 'is plain ES5', () => {
		expect( es5( read( 'accordion.js' ) ) ).toEqual( [] );
	} );

	it( 'closes the other items when single', () => {
		const { doc } = load( 'accordion.js', html( true ) );
		open( doc, 'b' );
		expect( [ 'a', 'b', 'c' ].map( ( id ) => doc.getElementById( id ).open ) ).toEqual( [ false, true, false ] );
	} );

	it( 'leaves the others alone otherwise', () => {
		const { doc } = load( 'accordion.js', html( false ) );
		open( doc, 'b' );
		expect( [ 'a', 'b', 'c' ].map( ( id ) => doc.getElementById( id ).open ) ).toEqual( [ true, true, false ] );
	} );
} );

describe( 'assets/nav-menu.js', () => {
	const html =
		'<nav class="wee-nav-menu wee-nav-menu--bp-mobile" data-wee-nav-menu><button type="button" class="wee-nav-menu__toggle" aria-expanded="false" aria-controls="m">x</button>' +
		'<ul id="m" class="wee-nav-menu__list"><li><a href="#a">A</a></li></ul></nav><p id="outside">out</p>';

	it( 'is plain ES5', () => {
		expect( es5( read( 'nav-menu.js' ) ) ).toEqual( [] );
	} );

	it( 'marks the menu as enhanced and toggles it', () => {
		const { doc } = load( 'nav-menu.js', html );
		const nav = doc.querySelector( 'nav' );
		const button = doc.querySelector( 'button' );
		expect( nav.classList.contains( 'wee-nav-menu--js' ) ).toBe( true );
		button.click();
		expect( nav.classList.contains( 'is-open' ) ).toBe( true );
		expect( button.getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		button.click();
		expect( nav.classList.contains( 'is-open' ) ).toBe( false );
		expect( button.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
	} );

	it( 'Escape closes and returns the focus; a click outside closes', () => {
		const { doc } = load( 'nav-menu.js', html );
		const nav = doc.querySelector( 'nav' );
		const button = doc.querySelector( 'button' );
		button.click();
		doc.querySelector( 'a' ).focus();
		keydown( doc.querySelector( 'a' ), 'Escape' );
		expect( nav.classList.contains( 'is-open' ) ).toBe( false );
		expect( doc.activeElement ).toBe( button );

		button.click();
		doc.getElementById( 'outside' ).click();
		expect( nav.classList.contains( 'is-open' ) ).toBe( false );
		expect( nav.className ).toBe( 'wee-nav-menu wee-nav-menu--bp-mobile wee-nav-menu--js' );
	} );
} );
