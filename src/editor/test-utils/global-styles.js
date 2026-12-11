/**
 * Test helper: wrap an element in a GlobalStylesProvider with a real
 * global styles store.
 */
import { createElement } from '@wordpress/element';
import { GlobalStylesProvider } from '../globalStyles/context';
import { createGlobalStylesStore } from '../globalStyles/store';

export const SAMPLE_TOKENS = {
	colors: [
		{ slug: 'primary', name: 'Primary', value: '#3858e9' },
		{ slug: 'accent', name: 'Accent', value: '#e65054' },
	],
	fonts: [ { slug: 'body', name: 'Body', stack: 'system-ui, sans-serif' } ],
	sizes: [ { slug: 'm', name: 'Medium', value: '1rem' }, { slug: 'xl', name: 'Extra large', value: '2rem' } ],
	showThemeColors: true,
};

export const SAMPLE_THEME = {
	colors: [ { slug: 'base', name: 'Base', value: 'var(--wp--preset--color--base)', color: '#ffffff' } ],
	fonts: [ { slug: 'serif', name: 'Serif', value: 'var(--wp--preset--font-family--serif)', color: '' } ],
	sizes: [ { slug: 'small', name: 'Small', value: 'var(--wp--preset--font-size--small)', color: '' } ],
};

export function withGlobalStyles( element, { data = SAMPLE_TOKENS, theme = SAMPLE_THEME, canEdit = true, managed = {}, managedLabels = {}, api = {}, hasPrevious = false, hasNext = false } = {} ) {
	const store = createGlobalStylesStore( { initial: data, api, hasPrevious, hasNext } );
	return { store, element: createElement( GlobalStylesProvider, { store, theme, canEdit, managed, managedLabels }, element ) };
}
