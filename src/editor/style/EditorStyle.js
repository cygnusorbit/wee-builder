/**
 * Editor preview of a block's per-device styles (shared by container, heading,
 * text, button and the other elements).
 *
 * The editor never uses the server's hashed class. Each block instance gets a
 * class derived from its clientId and a <style> element compiled with the same
 * compileStyle() the front end mirrors, so the canvas shows what visitors will
 * see for the device selected in the preview.
 *
 * hideStyle() is deliberately not applied here: a block hidden on the current
 * device must stay selectable. It gets the class
 * `wee-is-hidden-on-current-device` and a dimmed look instead.
 */
import { compileStyle } from './compile';

export const HIDDEN_CLASS = 'wee-is-hidden-on-current-device';

/**
 * Class name for one block instance: `wee-edit-<sanitised clientId>`.
 * Only [A-Za-z0-9_-] survives, so the result is always a safe selector.
 *
 * @param {*} clientId Block clientId.
 * @return {string} Class name.
 */
export function useEditorStyleClass( clientId ) {
	const id =
		typeof clientId === 'string'
			? clientId.replace( /[^A-Za-z0-9_-]/g, '' )
			: '';
	return 'wee-edit-' + ( id || 'unknown' );
}

/**
 * `wee-is-hidden-on-current-device` when weeAdvanced.hideOn lists the device.
 *
 * @param {Object} attributes Block attributes.
 * @param {string} device     'desktop' | 'tablet' | 'mobile'.
 * @return {string} Class name or ''.
 */
export function hiddenClassName( attributes, device ) {
	const advanced = attributes && attributes.weeAdvanced;
	const hideOn =
		advanced && typeof advanced === 'object' ? advanced.hideOn : null;
	return Array.isArray( hideOn ) && hideOn.includes( device )
		? HIDDEN_CLASS
		: '';
}

/**
 * Renders the <style> element for one block.
 *
 * @param {Object} props
 * @param {string} props.clientId   Block clientId.
 * @param {Object} props.attributes Block attributes (reads weeStyle).
 * @param {string} props.base       Optional static editor-only declarations
 *                                  (written by our own code, never user input)
 *                                  applied before the compiled styles.
 */
export function EditorStyle( { clientId, attributes, base = '' } ) {
	const cls = useEditorStyleClass( clientId );
	const selector = '.' + cls;
	const weeStyle = attributes ? attributes.weeStyle : undefined;

	const css =
		( base ? selector + '{' + base + '}' : '' ) +
		compileStyle( selector, weeStyle ) +
		selector +
		'.' +
		HIDDEN_CLASS +
		'{opacity:.45;outline:1px dashed currentColor}';

	// compileStyle() cannot emit '<'; keep a style element impossible to close early.
	if ( css.includes( '<' ) ) {
		return null;
	}

	return <style>{ css }</style>;
}

export default EditorStyle;
