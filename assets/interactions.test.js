/**
 * @jest-environment jsdom
 */
const ix = require( './interactions.js' );

describe( 'interactions runtime', () => {
	test( 'fade in goes from hidden to rest', () => {
		const f = ix.frames( { effect: 'fade', type: 'in' } );
		expect( f[ 0 ].opacity ).toBe( '0' );
		expect( f[ 1 ] ).toEqual( { opacity: '1', transform: 'none' } );
	} );

	test( 'out reverses the frames', () => {
		const f = ix.frames( { effect: 'fade', type: 'out' } );
		expect( f[ 0 ].opacity ).toBe( '1' );
		expect( f[ 1 ].opacity ).toBe( '0' );
	} );

	test( 'slide in from the left starts off to the left', () => {
		expect( ix.frames( { effect: 'slide', type: 'in', direction: 'left' } )[ 0 ].transform ).toBe( 'translate3d(-100%,0,0)' );
	} );

	test( 'custom effect builds a transform from both sides', () => {
		const f = ix.frames( { effect: 'custom', custom: { from: { opacity: 0, moveY: 40 }, to: { opacity: 100 } } } );
		expect( f[ 0 ].opacity ).toBe( '0' );
		expect( f[ 0 ].transform ).toContain( 'translate3d(0px,40px,0px)' );
		expect( f[ 1 ].opacity ).toBe( '1' );
		expect( f[ 1 ].transform ).toContain( 'scale(1,1)' );
	} );

	test( 'options: defaults, times, loop', () => {
		expect( ix.options( {} ) ).toMatchObject( { duration: 600, delay: 0, iterations: 1, fill: 'both' } );
		expect( ix.options( { repeat: 'times', times: 3 } ).iterations ).toBe( 3 );
		expect( ix.options( { repeat: 'loop' } ).iterations ).toBe( Infinity );
	} );

	test( 'init plays load interactions on public elements only', () => {
		const calls = [];
		Element.prototype.animate = function ( kf, opts ) {
			calls.push( [ this.id, opts ] );
			return { pause() {}, play() {}, cancel() {}, reverse() {} };
		};
		document.body.innerHTML =
			'<div id="a" data-wee-ix=\'[{"trigger":"load","effect":"fade","type":"in"}]\'></div>' +
			'<div id="b" data-wee-id="x" data-wee-ix=\'[{"trigger":"load","effect":"fade","type":"in"}]\'></div>' +
			'<div id="c" data-wee-ix=\'[{"trigger":"load","effect":"fade","devices":["mobile"]}]\'></div>';
		window.innerWidth = 1400;
		ix.init();
		expect( calls.map( ( c ) => c[ 0 ] ) ).toEqual( [ 'a' ] );
	} );
} );
