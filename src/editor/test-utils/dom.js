/**
 * DOM helpers for component tests: render with react-dom/client inside act,
 * and drive inputs the way a user would. No @testing-library needed.
 */
import * as React from 'react';
import { createRoot } from 'react-dom/client';

const act =
	React.act ||
	// React < 18.3 exposes act from test-utils.
	// eslint-disable-next-line import/no-extraneous-dependencies
	require( 'react-dom/test-utils' ).act;

const mounted = [];

export function render( element ) {
	global.IS_REACT_ACT_ENVIRONMENT = true;
	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = createRoot( container );
	act( () => root.render( element ) );
	mounted.push( { root, container } );
	return {
		container,
		rerender: ( next ) => act( () => root.render( next ) ),
	};
}

export function cleanup() {
	while ( mounted.length ) {
		const { root, container } = mounted.pop();
		act( () => root.unmount() );
		container.remove();
	}
}

export function click( element ) {
	act( () => {
		element.dispatchEvent( new MouseEvent( 'click', { bubbles: true } ) );
	} );
}

export function type( element, value ) {
	const isSelect = element.tagName === 'SELECT';
	const proto = isSelect
		? window.HTMLSelectElement.prototype
		: window.HTMLInputElement.prototype;
	Object.getOwnPropertyDescriptor( proto, 'value' ).set.call( element, value );
	act( () => {
		element.dispatchEvent(
			new Event( isSelect ? 'change' : 'input', { bubbles: true } )
		);
	} );
}

export function blur( element ) {
	act( () => {
		element.dispatchEvent( new FocusEvent( 'focusout', { bubbles: true } ) );
	} );
}

export const byLabel = ( container, label ) =>
	container.querySelector( '[aria-label="' + label + '"]' );

export const byRole = ( container, role ) =>
	Array.from( container.querySelectorAll( '[role="' + role + '"]' ) );

export const texts = ( container, selector ) =>
	Array.from( container.querySelectorAll( selector ) ).map(
		( node ) => node.textContent
	);
