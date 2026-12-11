/**
 * P4a config and API: repeater fields and global styles in the editor
 * config; global styles routes; render with a draft.
 */
import { createApi } from './api';
import { normalizeConfig, normalizeGlobalStyles } from './config';

const elements = require( '../../../tests/fixtures/editor/elements.json' );

describe( 'P4a config', () => {
	it( 'keeps repeater item schemas from the PHP config (social icons)', () => {
		const config = normalizeConfig( { postId: 1, elements } );
		const items = config.elementMap[ 'social-icons' ].schema.find( ( f ) => f.key === 'items' );
		expect( items.type ).toBe( 'repeater' );
		expect( items.title_key ).toBe( 'network' );
		expect( items.max ).toBe( 20 );
		expect( items.item_schema.map( ( f ) => f.key ) ).toEqual( [ 'network', 'url', 'label' ] );
		const network = items.item_schema[ 0 ];
		expect( network.options.map( ( o ) => o.value ) ).toEqual( [ 'facebook', 'x', 'instagram', 'linkedin', 'youtube', 'tiktok', 'github', 'pinterest', 'whatsapp', 'telegram', 'email', 'rss' ] );
		expect( config.elementMap[ 'social-icons' ].defaults.items ).toHaveLength( 3 );
	} );

	it( 'has every P4a element with a category', () => {
		const config = normalizeConfig( { postId: 1, elements } );
		expect( [ 'image-box', 'icon-box', 'counter', 'social-icons', 'site-logo', 'search' ].map( ( t ) => config.elementMap[ t ].category ) ).toEqual(
			[ 'media', 'basic', 'basic', 'basic', 'site', 'site' ]
		);
	} );

	it( 'normalizes global styles', () => {
		const gs = normalizeGlobalStyles( {
			data: { colors: [ { slug: 'Primary', value: '#FFF' }, { slug: 'bad slug', value: '#000' } ] },
			theme: { colors: [ { slug: 'base', name: 'Base', value: 'var(--wp--preset--color--base)', color: '#fff' } ] },
			canEdit: true,
		} );
		expect( gs.data.colors ).toEqual( [ { slug: 'primary', name: 'primary', value: '#fff' } ] );
		expect( gs.theme.colors ).toHaveLength( 1 );
		expect( gs.canEdit ).toBe( true );
		const none = normalizeConfig( {} ).globalStyles;
		expect( none ).toEqual( { data: { colors: [], fonts: [], sizes: [], showThemeColors: true }, theme: { colors: [], fonts: [], sizes: [] }, managed: {}, managedLabels: {}, canEdit: false, hasPrevious: false, hasNext: false } );
		// Colours managed on the Options page: only non-empty strings are kept (wee-patch-227).
		expect( normalizeConfig( { globalStyles: { managed: { primary: '#abcdef', bad: 3, empty: '' } } } ).globalStyles.managed ).toEqual( { primary: '#abcdef' } );
	} );
} );

describe( 'P4a api', () => {
	it( 'global styles routes and render with a draft', async () => {
		const calls = [];
		const api = createApi( ( o ) => {
			calls.push( o );
			return Promise.resolve( {} );
		} );
		await api.getGlobalStyles();
		await api.saveGlobalStyles( { colors: [] } );
		await api.renderDocument( 3, { root: [] }, { colors: [] } );
		await api.renderDocument( 3, { root: [] } );
		expect( calls ).toEqual( [
			{ path: '/wee-builder/v1/global-styles', method: 'GET' },
			{ path: '/wee-builder/v1/global-styles', method: 'POST', data: { data: { colors: [] } } },
			{ path: '/wee-builder/v1/render', method: 'POST', data: { post_id: 3, tree: { root: [] }, global_styles: { colors: [] } } },
			{ path: '/wee-builder/v1/render', method: 'POST', data: { post_id: 3, tree: { root: [] } } },
		] );
	} );
} );
