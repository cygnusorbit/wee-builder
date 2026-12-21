import { initInputMode, isNavigationKey } from './inputMode';

const press = ( init ) =>
	document.dispatchEvent( new KeyboardEvent( 'keydown', { bubbles: true, ...init } ) );
const click = () => document.dispatchEvent( new MouseEvent( 'mousedown', { bubbles: true } ) );
const mode = () => document.documentElement.getAttribute( 'data-wee-input' );

describe( 'inputMode', () => {
	let stop;
	beforeEach( () => {
		stop = initInputMode( document );
	} );
	afterEach( () => stop() );

	it( 'starts with no mode (ring visible by default)', () => {
		expect( document.documentElement.hasAttribute( 'data-wee-input' ) ).toBe( false );
	} );

	it( 'switches to pointer on mouse press', () => {
		click();
		expect( mode() ).toBe( 'pointer' );
	} );

	it( 'switches to keyboard on Tab and arrows', () => {
		click();
		press( { key: 'Tab' } );
		expect( mode() ).toBe( 'keyboard' );
		click();
		press( { key: 'ArrowDown' } );
		expect( mode() ).toBe( 'keyboard' );
	} );

	it( 'ignores shortcuts such as Cmd+Shift+4 (screenshots)', () => {
		click();
		press( { key: 'Meta', metaKey: true } );
		press( { key: 'Shift', metaKey: true, shiftKey: true } );
		press( { key: '4', metaKey: true, shiftKey: true } );
		expect( mode() ).toBe( 'pointer' );
	} );

	it( 'isNavigationKey rejects modifier combos', () => {
		expect( isNavigationKey( { key: 'Tab' } ) ).toBe( true );
		expect( isNavigationKey( { key: 'Tab', ctrlKey: true } ) ).toBe( false );
		expect( isNavigationKey( { key: 'a' } ) ).toBe( false );
	} );

	it( 'cleans up', () => {
		click();
		stop();
		expect( document.documentElement.hasAttribute( 'data-wee-input' ) ).toBe( false );
	} );
} );
