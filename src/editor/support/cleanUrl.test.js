/**
 * P5: the take over arguments do not stay in the address bar.
 */
import { cleanEditorUrl, stripOneTimeArgs } from './cleanUrl';

const BASE = 'http://localhost:8860/wp-admin/admin.php?page=wee-editor&post=10';

describe( 'cleanEditorUrl', () => {
	it( 'removes take_over and _wpnonce, keeps the rest and the hash', () => {
		expect( cleanEditorUrl( BASE + '&take_over=1&_wpnonce=abc123' ) ).toBe( BASE );
		expect( cleanEditorUrl( BASE + '&take_over=1&_wpnonce=abc#x' ) ).toBe( BASE + '#x' );
		expect( cleanEditorUrl( 'http://h/a.php?take_over=1&_wpnonce=n' ) ).toBe( 'http://h/a.php' );
		expect( cleanEditorUrl( 'http://h/a.php?_wpnonce=n&page=wee-editor&take%5Fover=1' ) ).toBe( 'http://h/a.php?page=wee-editor' );
	} );

	it( 'returns null when there is nothing to remove', () => {
		expect( cleanEditorUrl( BASE ) ).toBeNull();
		expect( cleanEditorUrl( 'http://h/a.php' ) ).toBeNull();
		expect( cleanEditorUrl( BASE + '&take_overx=1' ) ).toBeNull();
	} );
} );

describe( 'stripOneTimeArgs', () => {
	it( 'replaces the address with history.replaceState once', () => {
		const calls = [];
		const win = {
			location: { href: BASE + '&take_over=1&_wpnonce=abc' },
			history: { state: { k: 1 }, replaceState: ( state, title, url ) => calls.push( [ state, url ] ) },
		};
		expect( stripOneTimeArgs( win ) ).toBe( true );
		expect( calls ).toEqual( [ [ { k: 1 }, BASE ] ] );
		win.location.href = BASE;
		expect( stripOneTimeArgs( win ) ).toBe( false );
		expect( calls ).toHaveLength( 1 );
	} );

	it( 'does nothing without history or when replaceState throws', () => {
		expect( stripOneTimeArgs( { location: { href: BASE + '&take_over=1' } } ) ).toBe( false );
		const win = {
			location: { href: BASE + '&take_over=1' },
			history: {
				replaceState: () => {
					throw new Error( 'SecurityError' );
				},
			},
		};
		expect( stripOneTimeArgs( win ) ).toBe( false );
	} );
} );
