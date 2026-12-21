import { isValidElement } from '@wordpress/element';
import * as icons from './element-icons';

describe( 'element icons', () => {
	const names = [
		'containerIcon', 'columnIcon', 'headingIcon', 'textIcon', 'buttonIcon',
		'imageIcon', 'iconIcon', 'spacerIcon', 'dividerIcon',
		'imageBoxIcon', 'iconBoxIcon', 'counterIcon', 'socialIconsIcon', 'siteLogoIcon', 'searchIcon',
		'tabsIcon', 'accordionIcon', 'navMenuIcon', 'postsGridIcon',
	];

	it.each( names )( '%s is an svg element', ( name ) => {
		expect( isValidElement( icons[ name ] ) ).toBe( true );
		expect( icons[ name ].type ).toBe( 'svg' );
		expect( icons[ name ].props.viewBox ).toBe( '0 0 24 24' );
	} );

	it( 'every icon is different', () => {
		const sigs = names.map( ( n ) => JSON.stringify( icons[ n ].props.children ) );
		expect( new Set( sigs ).size ).toBe( names.length );
	} );

	it( 'maps every core element type to its icon', () => {
		expect( Object.keys( icons.ELEMENT_ICONS ).sort() ).toEqual(
			[
				'accordion', 'announcement-bar', 'badge', 'before-after', 'browser-frame', 'button', 'code-block', 'color-scheme-toggle', 'column', 'container', 'countdown', 'counter', 'custom-cursor',
				'data-table', 'divider', 'download-button', 'floating-objects', 'heading', 'icon', 'icon-box', 'icon-list', 'image', 'image-box', 'marquee', 'nav-menu', 'posts-grid', 'pricing-list', 'pricing-plan',
				'pricing-toggle', 'progress-bar', 'scroll-progress', 'search', 'section-rail', 'share-buttons', 'site-logo', 'social-icons', 'spacer', 'tabs', 'testimonial', 'text', 'timeline', 'video',
			]
		);
		expect( icons.elementIcon( 'heading' ) ).toBe( icons.headingIcon );
		expect( icons.elementIcon( 'nope' ) ).toBe( icons.containerIcon );
		expect( icons.elementIcon( 'constructor' ) ).toBe( icons.containerIcon );
	} );
} );
