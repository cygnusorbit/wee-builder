/**
 * Test stand-in for the block-level parts of @wordpress/block-editor, on top of
 * ./wp-block-editor (InspectorControls, useSettings).
 *
 *   jest.mock( '@wordpress/block-editor', () => require( '<rel>/test-utils/wp-block-editor-blocks' ), { virtual: true } );
 *
 * useBlockProps.save returns only what it is given (the real one also adds the
 * generated class unless supports.className is false, as it is for wee blocks).
 * useInnerBlocksProps puts the orientation in data-orientation and renders a
 * marker where the inner blocks go.
 */
export * from './wp-block-editor';

export function useBlockProps( props = {} ) {
	return { ...props };
}

useBlockProps.save = ( props = {} ) => ( { ...props } );

export function useInnerBlocksProps( props = {}, options = {} ) {
	return {
		...props,
		'data-orientation': options.orientation || '',
		children: <div data-testid="inner-blocks" />,
	};
}

export function InnerBlocks() {
	return <div data-testid="inner-blocks" />;
}

InnerBlocks.Content = function InnerBlocksContent() {
	return null;
};
