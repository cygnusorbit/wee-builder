/**
 * Day / dark button of the admin header (wee-patch-1322).
 */
it( 'toggles the dark class and remembers it', () => {
	window.localStorage.setItem( 'weeAdminTheme', 'dark' );
	document.body.innerHTML = '<button data-wee-theme-toggle><svg><path /></svg></button>';
	jest.isolateModules( () => require( './admin-theme.js' ) );
	const button = document.querySelector( 'button' );
	expect( document.body.classList.contains( 'wee-adm-dark' ) ).toBe( true );
	expect( button.getAttribute( 'aria-pressed' ) ).toBe( 'true' );
	button.querySelector( 'path' ).dispatchEvent( new window.MouseEvent( 'click', { bubbles: true } ) );
	expect( document.body.classList.contains( 'wee-adm-dark' ) ).toBe( false );
	expect( window.localStorage.getItem( 'weeAdminTheme' ) ).toBe( 'light' );
	button.click();
	expect( window.localStorage.getItem( 'weeAdminTheme' ) ).toBe( 'dark' );
} );
