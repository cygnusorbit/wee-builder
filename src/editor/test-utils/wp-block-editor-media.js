/**
 * Test stand-in for @wordpress/block-editor with the media components, on top
 * of ./wp-block-editor-blocks.
 *
 *   jest.mock( '@wordpress/block-editor', () => require( '<rel>/test-utils/wp-block-editor-media' ), { virtual: true } );
 *
 * MediaPlaceholder renders a "Select image" button and MediaUpload calls its
 * render prop; both "pick" pickedMedia when activated.
 */
import * as React from 'react';

export * from './wp-block-editor-blocks';

export const pickedMedia = {
	id: 7,
	url: 'https://example.com/picked.jpg',
	alt: 'Picked alt',
};

export function MediaPlaceholder( { onSelect, labels = {} } ) {
	return (
		<div data-testid="media-placeholder">
			<span>{ labels.title }</span>
			<button type="button" onClick={ () => onSelect( pickedMedia ) }>
				Select image
			</button>
		</div>
	);
}

export function MediaUpload( { onSelect, render } ) {
	return <>{ render( { open: () => onSelect( pickedMedia ) } ) }</>;
}
