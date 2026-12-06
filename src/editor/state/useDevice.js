/**
 * Editor preview device hook.
 *
 * Maps WordPress's editor preview device type to the Wee-Builder device keys
 * ('desktop' | 'tablet' | 'mobile') used inside the weeStyle attribute.
 */
import { useSelect } from '@wordpress/data';

/**
 * Pure mapping from the WordPress preview type ('Desktop' | 'Tablet' |
 * 'Mobile', case-insensitive) to a Wee-Builder device. Anything unknown,
 * including non-strings, is 'desktop'.
 *
 * @param {*} type Preview device type as reported by WordPress.
 * @return {'desktop'|'tablet'|'mobile'} Device key.
 */
export function deviceFromPreviewType( type ) {
	if ( typeof type !== 'string' ) {
		return 'desktop';
	}
	switch ( type.trim().toLowerCase() ) {
		case 'tablet':
			return 'tablet';
		case 'mobile':
			return 'mobile';
		default:
			return 'desktop';
	}
}

/**
 * Reads the raw preview device type from the editor stores. Recent WordPress
 * exposes `getDeviceType()` on `core/editor`; older versions only have
 * `__experimentalGetPreviewDeviceType()` on `core/edit-post`. Missing stores
 * or selectors never throw.
 *
 * @param {Function} select The `select` function given by useSelect.
 * @return {*} Raw device type, or undefined when unavailable.
 */
export function readPreviewType( select ) {
	try {
		const editor = select( 'core/editor' );
		if ( editor && typeof editor.getDeviceType === 'function' ) {
			return editor.getDeviceType();
		}
	} catch ( e ) {
		// Store not registered: fall through to the legacy store.
	}
	try {
		const editPost = select( 'core/edit-post' );
		if (
			editPost &&
			typeof editPost.__experimentalGetPreviewDeviceType === 'function'
		) {
			return editPost.__experimentalGetPreviewDeviceType();
		}
	} catch ( e ) {
		// Store not registered: default to desktop.
	}
	return undefined;
}

/**
 * Current editor preview device.
 *
 * @return {'desktop'|'tablet'|'mobile'} Device key.
 */
export function useDevice() {
	return useSelect(
		( select ) => deviceFromPreviewType( readPreviewType( select ) ),
		[]
	);
}
