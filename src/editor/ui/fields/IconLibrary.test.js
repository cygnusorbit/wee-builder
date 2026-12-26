/**
 * "More Icon" dialog (wee-patch-1317).
 */
import { createRoot } from '@wordpress/element';
import { act } from 'react';
import { IconLibrary, iconSetOf } from './IconLibrary';

global.IS_REACT_ACT_ENVIRONMENT = true;

const SETS = { solid: { house: 'M1 1h2v2z', heart: 'M2 2h2v2z' }, brands: { github: 'M3 3h2v2z' } };

it( 'closes with its button', async () => {
	window.fetch = jest.fn( () => Promise.resolve( { ok: true, json: () => Promise.resolve( {} ) } ) );
	const host = document.body.appendChild( document.createElement( 'div' ) );
	const root = createRoot( host );
	const closed = jest.fn();
	await act( async () => root.render( <IconLibrary baseUrl="/close/" value="" onSelect={ () => {} } onClose={ closed } /> ) );
	await act( async () => host.querySelector( '[aria-label="Close"]' ).click() );
	expect( closed ).toHaveBeenCalled();
	await act( async () => root.unmount() );
	host.remove();
} );

it( 'reads the set of a slug', () => {
	expect( iconSetOf( 'fa-brands-github' ) ).toBe( 'brands' );
	expect( iconSetOf( 'arrow-down' ) ).toBe( '' );
} );

it( 'adds a tab for each custom set and picks its icon', async () => {
	window.fetch = jest.fn( () => Promise.resolve( { ok: true, json: () => Promise.resolve( {} ) } ) );
	const host = document.body.appendChild( document.createElement( 'div' ) );
	const root = createRoot( host );
	const picked = jest.fn();
	const custom = [ { id: 7, label: 'My set', icons: [ { name: 'rocket', width: 1024, paths: [ 'M0 0h9v9z' ] } ] } ];
	await act( async () => root.render( <IconLibrary baseUrl="/other/" custom={ custom } value="" onSelect={ picked } onClose={ () => {} } /> ) );
	const tabs = host.querySelectorAll( '[role="tab"]' );
	expect( Array.from( tabs ).map( ( t ) => t.textContent ) ).toEqual( [ 'Solid', 'Regular', 'Brands', 'My set' ] );
	await act( async () => tabs[ 3 ].click() );
	await act( async () => host.querySelector( '[role="option"]' ).click() );
	expect( picked ).toHaveBeenCalledWith( 'custom-7-rocket' );
	await act( async () => root.unmount() );
	host.remove();
} );

it( 'lists a set, searches it, switches tabs and picks a slug', async () => {
	window.fetch = jest.fn( ( url ) => Promise.resolve( { ok: true, json: () => Promise.resolve( SETS[ /free-(\w+)\.json/.exec( url )[ 1 ] ] ) } ) );
	const host = document.body.appendChild( document.createElement( 'div' ) );
	const root = createRoot( host );
	const picked = jest.fn();
	await act( async () => root.render( <IconLibrary baseUrl="/icons/" value="" onSelect={ picked } onClose={ () => {} } /> ) );
	const names = () => Array.from( host.querySelectorAll( '[role="option"]' ) ).map( ( b ) => b.getAttribute( 'aria-label' ) );
	expect( names() ).toEqual( [ 'House', 'Heart' ] );
	const search = host.querySelector( 'input[type="search"]' );
	await act( async () => {
		Object.getOwnPropertyDescriptor( window.HTMLInputElement.prototype, 'value' ).set.call( search, 'hea' );
		search.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	} );
	expect( names() ).toEqual( [ 'Heart' ] );
	await act( async () => {
		Object.getOwnPropertyDescriptor( window.HTMLInputElement.prototype, 'value' ).set.call( search, '' );
		search.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	} );
	await act( async () => host.querySelectorAll( '[role="tab"]' )[ 2 ].click() );
	await act( async () => host.querySelector( '[role="option"]' ).click() );
	expect( picked ).toHaveBeenCalledWith( 'fa-brands-github' );
	await act( async () => root.unmount() );
	host.remove();
} );
