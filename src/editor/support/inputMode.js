/**
 * Input-mode tracker (patch 309).
 *
 * Keeps `<html data-wee-input>` at "pointer" or "keyboard" so CSS can hide
 * focus rings while the mouse is in use and keep them for keyboard users.
 * Key presses with Cmd/Ctrl/Alt (shortcuts, screenshots) are ignored.
 */
const NAV_KEYS = [
	'Tab',
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'Enter',
	' ',
	'Home',
	'End',
	'PageUp',
	'PageDown',
];

export function isNavigationKey( event ) {
	if ( event.metaKey || event.ctrlKey || event.altKey ) {
		return false;
	}
	return NAV_KEYS.includes( event.key );
}

export function initInputMode( doc = document ) {
	const html = doc.documentElement;
	const set = ( mode ) => {
		if ( html.getAttribute( 'data-wee-input' ) !== mode ) {
			html.setAttribute( 'data-wee-input', mode );
		}
	};
	const onPointer = () => set( 'pointer' );
	const onKey = ( event ) => {
		if ( isNavigationKey( event ) ) {
			set( 'keyboard' );
		}
	};
	doc.addEventListener( 'pointerdown', onPointer, true );
	doc.addEventListener( 'mousedown', onPointer, true );
	doc.addEventListener( 'keydown', onKey, true );
	return () => {
		doc.removeEventListener( 'pointerdown', onPointer, true );
		doc.removeEventListener( 'mousedown', onPointer, true );
		doc.removeEventListener( 'keydown', onKey, true );
		html.removeAttribute( 'data-wee-input' );
	};
}
