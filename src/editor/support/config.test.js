import { normalizeConfig, readConfig, normalizeOptions, DEFAULT_DEVICES } from './config';
import { rawConfig } from '../test-utils/editor-config';

describe( 'editor config', () => {
	afterEach( () => {
		delete window.weeEditorConfig;
	} );

	it( 'gives safe defaults for a missing config', () => {
		const c = readConfig( {} );
		expect( c.postId ).toBe( 0 );
		expect( c.elements ).toEqual( [] );
		expect( c.elementMap ).toEqual( {} );
		expect( c.breakpoints ).toEqual( { tablet: 1024, mobile: 767 } );
		expect( c.devices ).toBe( DEFAULT_DEVICES );
		expect( c.tier ).toBe( 'free' );
	} );

	it( 'reads window.weeEditorConfig', () => {
		window.weeEditorConfig = rawConfig();
		const c = readConfig();
		expect( c.postId ).toBe( 42 );
		expect( c.title ).toBe( 'Test page' );
		expect( Object.keys( c.elementMap ) ).toEqual( [ 'container', 'column', 'heading', 'text', 'button', 'image', 'icon', 'spacer', 'divider' ] );
		expect( c.elementMap.column.explicitParentOnly ).toBe( true );
		expect( c.elementMap.container.childWrapper ).toBe( 'column' );
		expect( c.elementMap.heading.allowedChildren ).toBeNull();
		expect( c.devices.map( ( d ) => [ d.key, d.width ] ) ).toEqual( [ [ 'desktop', null ], [ 'tablet', 768 ], [ 'mobile', 375 ] ] );
	} );

	it( 'drops malformed elements and fields; first element of a type wins', () => {
		const c = normalizeConfig( {
			postId: -3,
			tier: 'gold',
			elements: [
				null,
				{ type: '' },
				{ type: 'a', label: 'A', schema: [ { key: 'x', type: 'text' }, { type: 'text' }, 'junk' ], styleGroups: [ 'spacing', 3 ] },
				{ type: 'a', label: 'Second' },
			],
		} );
		expect( c.postId ).toBe( 0 );
		expect( c.tier ).toBe( 'free' );
		expect( c.elements ).toHaveLength( 1 );
		expect( c.elementMap.a.label ).toBe( 'A' );
		expect( c.elementMap.a.schema ).toEqual( [ { key: 'x', type: 'text', label: 'x', tab: 'content' } ] );
		expect( c.elementMap.a.styleGroups ).toEqual( [ 'spacing' ] );
	} );

	it( 'select options: object or ordered list', () => {
		expect( normalizeOptions( { boxed: 'Boxed', full: 'Full' } ) ).toEqual( [ { value: 'boxed', label: 'Boxed' }, { value: 'full', label: 'Full' } ] );
		expect( normalizeOptions( [ { value: '', label: 'Same' }, { value: '1_2', label: '1/2' } ] ) ).toEqual( [ { value: '', label: 'Same' }, { value: '1_2', label: '1/2' } ] );
		expect( normalizeOptions( [ 'a', 2 ] ) ).toEqual( [ { value: 'a', label: 'a' }, { value: '2', label: '2' } ] );
		expect( normalizeOptions( null ) ).toEqual( [] );
	} );
} );
