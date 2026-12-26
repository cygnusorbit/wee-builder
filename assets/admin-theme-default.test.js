/**
 * Dark is the default (wee-patch-1329).
 */
it( 'is dark when nothing has been chosen', () => {
	window.localStorage.removeItem( 'weeAdminTheme' );
	document.body.innerHTML = '<button data-wee-theme-toggle></button>';
	jest.isolateModules( () => require( './admin-theme.js' ) );
	expect( document.body.classList.contains( 'wee-adm-dark' ) ).toBe( true );
} );
