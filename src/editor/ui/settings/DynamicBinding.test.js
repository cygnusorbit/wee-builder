import { act } from 'react';
import { createElement } from '@wordpress/element';
import { renderPlain, change, click } from '../../test-utils/editor-render';
import { DynamicBinding, tagsForField, nextDynamic } from './DynamicBinding';
import { normalizeDynamicTags } from '../../support/config';
import { cleanDynamic } from '../../store/reducer';

const TAGS = normalizeDynamicTags( [
	{ slug: 'post_title', label: 'Post title', group: 'Post', returns: 'text' },
	{ slug: 'post_date', label: 'Post date', group: 'Post', returns: 'text', args: [ { key: 'format', label: 'Format', placeholder: 'F j, Y' } ] },
	{ slug: 'post_url', label: 'Post URL', group: 'Post', returns: 'url' },
	{ slug: 'featured_image', label: 'Featured image', group: 'Post', returns: 'image' },
	{ slug: 'Bad Slug', label: 'x' },
	'junk',
] );

describe( 'dynamic tags config', () => {
	it( 'keeps only well-formed tags', () => {
		expect( TAGS.map( ( t ) => t.slug ) ).toEqual( [ 'post_title', 'post_date', 'post_url', 'featured_image' ] );
		expect( TAGS[ 1 ].args ).toEqual( [ { key: 'format', label: 'Format', placeholder: 'F j, Y' } ] );
		expect( normalizeDynamicTags( null ) ).toEqual( [] );
	} );

	it( 'matches tags to field types', () => {
		expect( tagsForField( TAGS, 'text' ).map( ( t ) => t.slug ) ).toEqual( [ 'post_title', 'post_date' ] );
		expect( tagsForField( TAGS, 'richtext' ) ).toHaveLength( 2 );
		expect( tagsForField( TAGS, 'link' ).map( ( t ) => t.slug ) ).toEqual( [ 'post_url' ] );
		expect( tagsForField( TAGS, 'image' ).map( ( t ) => t.slug ) ).toEqual( [ 'featured_image' ] );
		expect( tagsForField( TAGS, 'toggle' ) ).toEqual( [] );
		expect( tagsForField( undefined, 'text' ) ).toEqual( [] );
	} );
} );

describe( 'nextDynamic / cleanDynamic', () => {
	it( 'sets and removes one field', () => {
		const a = nextDynamic( undefined, 'text', { tag: 'post_title', args: {} } );
		expect( a ).toEqual( { text: { tag: 'post_title', args: {} } } );
		expect( nextDynamic( a, 'text', null ) ).toEqual( {} );
	} );

	it( 'drops bad keys, tags and args like the PHP sanitizer', () => {
		expect(
			cleanDynamic( {
				text: { tag: 'post_date', args: { format: 'Y', 'Bad Key': 'x', n: 5, arr: [ 1 ] } },
				'bad key': { tag: 'x' },
				url: { tag: 'Bad Tag!' },
				link: 'nope',
			} )
		).toEqual( { text: { tag: 'post_date', args: { format: 'Y', n: '5' } } } );
		expect( cleanDynamic( 'x' ) ).toEqual( {} );
	} );
} );

describe( 'DynamicBinding', () => {
	const field = { key: 'text', label: 'Text', type: 'text' };
	const mount = ( props ) => renderPlain( createElement( DynamicBinding, { field, tags: TAGS, binding: null, onChange: () => {}, ...props } ) );
	const key = ( el, k ) => act( () => { el.dispatchEvent( new KeyboardEvent( 'keydown', { key: k, bubbles: true } ) ); } );
	const openPopup = ( r ) => click( r.container.querySelector( '.wee-dyn-add' ) );
	const names = ( r ) => [ ...r.container.querySelectorAll( '[role=option]' ) ].map( ( o ) => o.textContent );

	it( 'renders nothing when no tag fits the field', () => {
		const r = mount( { field: { key: 'x', label: 'X', type: 'toggle' } } );
		expect( r.container.innerHTML ).toBe( '' );
		r.unmount();
	} );

	it( 'opens a popup with a search box and the grouped tags', () => {
		const r = mount();
		expect( r.container.querySelector( '[role=dialog]' ) ).toBeNull();
		openPopup( r );
		expect( r.container.querySelector( '[role=dialog]' ).getAttribute( 'aria-label' ) ).toBe( 'Dynamic tags' );
		expect( r.container.querySelector( 'input[placeholder]' ).getAttribute( 'placeholder' ) ).toMatch( /Search dynamic tags/ );
		expect( r.container.querySelector( '.wee-dyn-pop__group' ).textContent ).toBe( 'Post' );
		expect( names( r ) ).toEqual( [ 'Post title', 'Post date' ] );
		r.unmount();
	} );

	it( 'binds a tag when it is clicked, then closes', () => {
		const onChange = jest.fn();
		const r = mount( { onChange } );
		openPopup( r );
		click( r.container.querySelectorAll( '[role=option]' )[ 0 ] );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_title', args: {} } );
		expect( r.container.querySelector( '[role=dialog]' ) ).toBeNull();
		r.unmount();
	} );

	it( 'filters by the search text and picks with the keyboard', () => {
		const onChange = jest.fn();
		const r = mount( { onChange } );
		openPopup( r );
		const input = r.container.querySelector( '.wee-dyn-pop__input' );
		change( input, 'dat' );
		expect( names( r ) ).toEqual( [ 'Post date' ] );
		key( input, 'Enter' );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_date', args: {} } );
		r.unmount();
	} );

	it( 'moves with the arrow keys and closes with Escape', () => {
		const onChange = jest.fn();
		const r = mount( { onChange } );
		openPopup( r );
		const input = r.container.querySelector( '.wee-dyn-pop__input' );
		key( input, 'ArrowDown' );
		key( input, 'Enter' );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_date', args: {} } );
		openPopup( r );
		key( r.container.querySelector( '.wee-dyn-pop__input' ), 'Escape' );
		expect( r.container.querySelector( '[role=dialog]' ) ).toBeNull();
		r.unmount();
	} );

	it( 'says so when nothing matches', () => {
		const r = mount();
		openPopup( r );
		change( r.container.querySelector( '.wee-dyn-pop__input' ), 'zzz' );
		expect( r.container.querySelector( '.wee-dyn-pop__empty' ).textContent ).toBe( 'No dynamic tags found' );
		r.unmount();
	} );

	it( 'shows a bound tag as a chip and unbinds with its remove button', () => {
		const onChange = jest.fn();
		const r = mount( { onChange, binding: { tag: 'post_title', args: {} } } );
		expect( r.container.querySelector( '.wee-dyn-chip__name' ).textContent ).toBe( 'Post title' );
		expect( r.container.querySelector( '.wee-dyn-add' ) ).toBeNull();
		click( r.container.querySelector( '[aria-label="Remove dynamic tag"]' ) );
		expect( onChange ).toHaveBeenCalledWith( null );
		r.unmount();
	} );

	it( 'changes a bound tag from the chip', () => {
		const onChange = jest.fn();
		const r = mount( { onChange, binding: { tag: 'post_title', args: {} } } );
		click( r.container.querySelector( '.wee-dyn-chip__name' ) );
		expect( r.container.querySelector( '.is-selected' ).textContent ).toBe( 'Post title' );
		click( r.container.querySelectorAll( '[role=option]' )[ 1 ] );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_date', args: {} } );
		r.unmount();
	} );

	it( 'shows and edits the tag arguments', () => {
		const onChange = jest.fn();
		const r = mount( { onChange, binding: { tag: 'post_date', args: {} } } );
		const input = r.container.querySelector( 'input[type="text"]' );
		expect( input.getAttribute( 'placeholder' ) ).toBe( 'F j, Y' );
		change( input, 'Y-m-d' );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_date', args: { format: 'Y-m-d' } } );
		click( r.container.querySelector( '[aria-label="Dynamic tag settings"]' ) );
		expect( r.container.querySelector( 'input[type="text"]' ) ).toBeNull();
		r.unmount();
	} );

	it( 'keeps an unknown bound tag visible so it can be removed', () => {
		const r = mount( { binding: { tag: 'gone_tag', args: {} } } );
		expect( r.container.querySelector( '.wee-dyn-chip__name' ).textContent ).toBe( 'gone_tag' );
		expect( r.container.querySelector( '.is-missing' ) ).not.toBeNull();
		r.unmount();
	} );

	it( 'is opened by the field button when controlled', () => {
		const anchorRef = { current: document.createElement( 'button' ) };
		const onOpenChange = jest.fn();
		const r = mount( { open: true, onOpenChange, anchorRef } );
		expect( r.container.querySelector( '[role=dialog]' ) ).not.toBeNull();
		expect( r.container.querySelector( '.wee-dyn-add' ) ).toBeNull();
		click( r.container.querySelector( '.wee-dyn-pop__close' ) );
		expect( onOpenChange ).toHaveBeenCalledWith( false );
		r.unmount();
	} );
} );
