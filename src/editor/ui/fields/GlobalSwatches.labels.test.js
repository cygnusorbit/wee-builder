import { colorSwatches } from './GlobalSwatches';

const gs = ( extra = {} ) => ( {
	state: { data: { colors: [ { slug: 'primary', name: 'Primary', value: '#111111' } ], showThemeColors: false } },
	theme: { colors: [] },
	managed: { primary: '#222222', c1a2b: '#333333' },
	managedLabels: { primary: 'Primary colour', c1a2b: 'Brand teal' },
	...extra,
} );

describe( 'colorSwatches with palette names', () => {
	it( 'names a saved colour and a managed-only colour from the Options labels', () => {
		const names = colorSwatches( gs() ).map( ( s ) => s.name );
		expect( names ).toEqual( [ 'Primary colour', 'Brand teal' ] );
	} );

	it( 'falls back to the token name or slug without labels', () => {
		const names = colorSwatches( gs( { managedLabels: {} } ) ).map( ( s ) => s.name );
		expect( names ).toEqual( [ 'Primary', 'c1a2b' ] );
	} );
} );

describe( 'colorSwatches aliases', () => {
	it( 'lists one swatch for two slugs that share a label', () => {
		const g = {
			state: { data: { colors: [ { slug: 'bg', name: 'Background', value: '#ffffff' } ], showThemeColors: false } },
			theme: { colors: [] },
			managed: { bg: '#fff', background: '#fff' },
			managedLabels: { bg: 'Page background', background: 'Page background' },
		};
		expect( colorSwatches( g ).map( ( s ) => s.name ) ).toEqual( [ 'Page background' ] );
	} );
} );
