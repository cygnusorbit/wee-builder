/* wee-patch-1322: day / dark button of the WeellooW admin header. The choice is kept per browser. */
( function () {
	var KEY = 'weeAdminTheme';
	var DARK = 'wee-adm-dark';

	function apply( dark ) {
		document.body.classList.toggle( DARK, dark );
		Array.prototype.forEach.call( document.querySelectorAll( '[data-wee-theme-toggle]' ), function ( button ) {
			button.setAttribute( 'aria-pressed', dark ? 'true' : 'false' );
		} );
	}

	function stored() {
		try {
			return 'light' !== window.localStorage.getItem( KEY );
		} catch ( error ) {
			return true;
		}
	}

	document.addEventListener( 'click', function ( event ) {
		if ( ! event.target.closest || ! event.target.closest( '[data-wee-theme-toggle]' ) ) {
			return;
		}
		var dark = ! document.body.classList.contains( DARK );
		apply( dark );
		try {
			window.localStorage.setItem( KEY, dark ? 'dark' : 'light' );
		} catch ( error ) {
			/* Storage blocked: the choice lasts for this page only. */
		}
	} );

	window.addEventListener( 'storage', function ( event ) {
		if ( KEY === event.key ) {
			apply( 'light' !== event.newValue );
		}
	} );

	apply( stored() );
} )();
