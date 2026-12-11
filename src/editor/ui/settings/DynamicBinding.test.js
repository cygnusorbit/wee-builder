import { createElement } from '@wordpress/element';
import { renderPlain, change, click, pick } from '../../test-utils/editor-render';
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

	it( 'renders nothing when no tag fits the field', () => {
		const r = mount( { field: { key: 'x', label: 'X', type: 'toggle' } } );
		expect( r.container.innerHTML ).toBe( '' );
		r.unmount();
	} );

	it( 'binds a tag from the select', () => {
		const onChange = jest.fn();
		const r = mount( { onChange } );
		pick( r.container.querySelector( '.wee-select' ), 'post_title' );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_title', args: {} } );
		r.unmount();
	} );

	it( 'groups tags and starts on "Static value"', () => {
		const r = mount();
		expect( r.container.querySelector( '.wee-select' ).dataset.value ).toBe( '' );
		click( r.container.querySelector( '.wee-select' ) );
		expect( r.container.querySelector( '.wee-dd__group' ).textContent ).toBe( 'Post' );
		expect( r.container.querySelectorAll( '[role=option]' ) ).toHaveLength( 3 );
		r.unmount();
	} );

	it( 'unbinds with "Static value"', () => {
		const onChange = jest.fn();
		const r = mount( { onChange, binding: { tag: 'post_title', args: {} } } );
		pick( r.container.querySelector( '.wee-select' ), '' );
		expect( onChange ).toHaveBeenCalledWith( null );
		r.unmount();
	} );

	it( 'shows and edits the tag arguments', () => {
		const onChange = jest.fn();
		const r = mount( { onChange, binding: { tag: 'post_date', args: {} } } );
		const input = r.container.querySelector( 'input[type="text"]' );
		expect( input.getAttribute( 'placeholder' ) ).toBe( 'F j, Y' );
		change( input, 'Y-m-d' );
		expect( onChange ).toHaveBeenCalledWith( { tag: 'post_date', args: { format: 'Y-m-d' } } );
		r.unmount();
	} );

	it( 'keeps an unknown bound tag visible so it can be changed', () => {
		const r = mount( { binding: { tag: 'gone_tag', args: {} } } );
		expect( r.container.querySelector( '.wee-select' ).dataset.value ).toBe( 'gone_tag' );
		r.unmount();
	} );
} );
