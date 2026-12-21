/**
 * Wee-Builder editor entry, built to build/editor/app.js by webpack.config.js.
 *
 * Exposes the shared support modules on `window.weeBuilder.support` and,
 * when the page has `#wee-editor-root` (the editor page, P2b), mounts the
 * editor app there. Styles: ./app.css (built to build/editor/app.css).
 */
import './app.css';
import { mountEditor } from './mount';
import { createApi } from './support/api';
import { safeHref } from './support/safeHref';
import { ICONS, hasIcon } from './icons/lucide';
import { initInputMode } from './support/inputMode';

const root = ( window.weeBuilder = window.weeBuilder || {} );

root.support = Object.freeze( { createApi, safeHref, ICONS, hasIcon } );

function boot() {
	initInputMode();
	const mountPoint = document.getElementById( 'wee-editor-root' );
	if ( mountPoint && ! root.editor ) {
		root.editor = mountEditor( mountPoint );
	}
}

if ( typeof document !== 'undefined' ) {
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		boot();
	}
}
