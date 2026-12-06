/**
 * Test stand-in for @wordpress/block-editor (not installed locally).
 *
 *   jest.mock( '@wordpress/block-editor', () => require( '<rel>/test-utils/wp-block-editor' ), { virtual: true } );
 *
 * Use __setSettings( { 'color.palette': [ ... ] } ) to control useSettings.
 */
let settings = {};

export function __setSettings( next ) {
	settings = next || {};
}

export function useSettings( ...paths ) {
	return paths.map( ( path ) => settings[ path ] );
}

export function InspectorControls( { children } ) {
	return <div data-testid="inspector-controls">{ children }</div>;
}
