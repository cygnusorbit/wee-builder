/**
 * P4b config and API: the four new elements in the editor config, and the
 * template library routes.
 */
import { createApi, templatesPath } from './api';
import { normalizeConfig } from './config';
import { elementIcon, containerIcon } from '../icons/element-icons';

const elements = require( '../../../tests/fixtures/editor/elements.json' );

describe( 'P4b config', () => {
	const config = normalizeConfig( { postId: 1, elements } );
	const field = ( type, key ) => config.elementMap[ type ].schema.find( ( f ) => f.key === key );

	it( 'has every P4b element with a category and its own icon', () => {
		expect( [ 'tabs', 'accordion', 'nav-menu', 'posts-grid' ].map( ( t ) => config.elementMap[ t ].category ) ).toEqual( [ 'basic', 'basic', 'site', 'site' ] );
		[ 'tabs', 'accordion', 'nav-menu', 'posts-grid' ].forEach( ( t ) => {
			expect( config.elementMap[ t ].allowedChildren ).toBeNull();
			expect( elementIcon( config.elementMap[ t ].icon ) ).not.toBe( containerIcon );
		} );
	} );

	it( 'tabs and accordion items are repeaters of title + rich text', () => {
		[ 'tabs', 'accordion' ].forEach( ( t ) => {
			const items = field( t, 'items' );
			expect( items.type ).toBe( 'repeater' );
			expect( items.title_key ).toBe( 'title' );
			expect( items.min ).toBe( 1 );
			expect( items.item_schema.map( ( f ) => [ f.key, f.type ] ) ).toEqual( [ [ 'title', 'text' ], [ 'content', 'richtext' ] ] );
			expect( config.elementMap[ t ].defaults.items ).toHaveLength( 3 );
		} );
		expect( field( 'tabs', 'orientation' ).options.map( ( o ) => o.value ) ).toEqual( [ 'horizontal', 'vertical' ] );
		expect( field( 'accordion', 'singleOpen' ).type ).toBe( 'toggle' );
		expect( field( 'accordion', 'firstOpen' ).type ).toBe( 'toggle' );
	} );

	it( 'nav menu and posts grid options come from the server', () => {
		expect( field( 'nav-menu', 'menu' ).type ).toBe( 'select' );
		expect( field( 'nav-menu', 'menu' ).options[ 0 ].value ).toBe( '' );
		expect( field( 'nav-menu', 'breakpoint' ).options.map( ( o ) => o.value ) ).toEqual( [ 'tablet', 'mobile', 'none' ] );
		expect( field( 'posts-grid', 'postType' ).options.map( ( o ) => o.value ) ).toContain( 'post' );
		expect( field( 'posts-grid', 'postType' ).options.map( ( o ) => o.value ) ).not.toContain( 'attachment' );
		expect( [ 'columns', 'columnsTablet', 'columnsMobile' ].map( ( k ) => [ field( 'posts-grid', k ).min, field( 'posts-grid', k ).max ] ) ).toEqual( [ [ 1, 6 ], [ 1, 6 ], [ 1, 6 ] ] );
		expect( field( 'posts-grid', 'number' ).max ).toBe( 24 );
		[ 'showImage', 'showTitle', 'showExcerpt', 'showDate', 'showAuthor' ].forEach( ( k ) => expect( field( 'posts-grid', k ).type ).toBe( 'toggle' ) );
	} );
} );

describe( 'templates API', () => {
	it( 'builds the paths and calls', async () => {
		expect( templatesPath() ).toBe( '/wee-builder/v1/templates' );
		expect( templatesPath( 12 ) ).toBe( '/wee-builder/v1/templates/12' );
		expect( () => templatesPath( 'x' ) ).toThrow( RangeError );
		expect( () => templatesPath( 0 ) ).toThrow( RangeError );

		const fetcher = jest.fn( () => Promise.resolve( {} ) );
		const api = createApi( fetcher );
		await api.listTemplates();
		await api.getTemplate( 5 );
		await api.saveTemplate( { title: 'T', tree: { version: 1, root: [] } } );
		await api.deleteTemplate( 5 );
		expect( fetcher.mock.calls.map( ( c ) => c[ 0 ] ) ).toEqual( [
			{ path: '/wee-builder/v1/templates', method: 'GET' },
			{ path: '/wee-builder/v1/templates/5', method: 'GET' },
			{ path: '/wee-builder/v1/templates', method: 'POST', data: { title: 'T', kind: 'section', tree: { version: 1, root: [] } } },
			{ path: '/wee-builder/v1/templates/5', method: 'DELETE' },
		] );
		await expect( api.getTemplate( -1 ) ).rejects.toThrow( RangeError );
	} );
} );
