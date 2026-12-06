/**
 * Test stand-in for @wordpress/block-editor with RichText, on top of
 * ./wp-block-editor-blocks (InspectorControls, useSettings, useBlockProps,
 * InnerBlocks).
 *
 *   jest.mock( '@wordpress/block-editor', () => require( '<rel>/test-utils/wp-block-editor-text' ), { virtual: true } );
 *
 * RichText renders its tagName as a contenteditable element, passes every
 * other prop (className, aria-label ...) to it and records the settings that
 * matter in data attributes. RichText.Content renders the saved element with
 * the value as raw HTML, like the real one.
 */
import * as React from 'react';

export * from './wp-block-editor-blocks';

export function RichText( {
	tagName: Tag = 'div',
	value = '',
	onChange,
	allowedFormats,
	placeholder,
	identifier,
	// Accepted and ignored, so they never reach the DOM.
	withoutInteractiveFormatting, // eslint-disable-line no-unused-vars
	disableLineBreaks, // eslint-disable-line no-unused-vars
	...props
} ) {
	return (
		<Tag
			{ ...props }
			contentEditable
			suppressContentEditableWarning
			data-rich-text={ identifier || 'true' }
			data-allowed-formats={ JSON.stringify(
				allowedFormats === undefined ? null : allowedFormats
			) }
			data-placeholder={ placeholder }
			onInput={ ( event ) =>
				onChange && onChange( event.currentTarget.innerHTML )
			}
			dangerouslySetInnerHTML={ { __html: value } }
		/>
	);
}

RichText.Content = function RichTextContent( {
	tagName: Tag,
	value = '',
	...props
} ) {
	return Tag ? (
		<Tag { ...props } dangerouslySetInnerHTML={ { __html: value } } />
	) : (
		<span dangerouslySetInnerHTML={ { __html: value } } />
	);
};

const act =
	React.act ||
	// eslint-disable-next-line import/no-extraneous-dependencies
	require( 'react-dom/test-utils' ).act;

/**
 * Types into a RichText element the way the editor reports it: sets the HTML
 * and fires an input event.
 *
 * @param {HTMLElement} element The element rendered by RichText.
 * @param {string}      html    New inner HTML.
 */
export function typeRich( element, html ) {
	element.innerHTML = html;
	act( () => {
		element.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	} );
}
