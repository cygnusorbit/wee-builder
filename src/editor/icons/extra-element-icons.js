/**
 * Icons for the elements that are not in the core map: the Pro elements
 * (BuddyPress, myCRED, shop, EDD, theme builder, extended) plus a few
 * widgets that used to share a generic icon. Lucide-style 24x24 outlines
 * (https://lucide.dev, ISC licence, see LICENSE-lucide.txt).
 *
 * Each value is the inner SVG markup; svgFrom() adds the wrapper.
 */
import { createElement } from '@wordpress/element';

export const frame = ( inner ) =>
	createElement( 'svg', {
		xmlns: 'http://www.w3.org/2000/svg',
		viewBox: '0 0 24 24',
		width: 24,
		height: 24,
		fill: 'none',
		style: { fill: 'none' },
		stroke: 'currentColor',
		strokeWidth: 1.8,
		strokeLinecap: 'round',
		strokeLinejoin: 'round',
		'aria-hidden': true,
		focusable: 'false',
		dangerouslySetInnerHTML: { __html: inner },
	} );

const SHAPES = {
	users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
	network: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/>',
	profile: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 19a5 5 0 0 1 10 0"/>',
	activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
	bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
	coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/>',
	trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
	award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
	rank: '<path d="m17 11-5-5-5 5"/><path d="m17 18-5-5-5 5"/>',
	history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
	buyPoints: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
	form: '<path d="M5 4h1a3 3 0 0 1 3 3 3 3 0 0 1 3-3h1"/><path d="M13 20h-1a3 3 0 0 1-3-3 3 3 0 0 1-3 3H5"/><path d="M5 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h1"/><path d="M13 8h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7"/><path d="M9 7v10"/>',
	popup: '<rect width="18" height="14" x="3" y="5" rx="2"/><path d="M3 9h18"/><path d="m14 12 3 3m0-3-3 3"/>',
	slider: '<rect width="14" height="12" x="5" y="6" rx="2"/><path d="m2 10 2 2-2 2M22 10l-2 2 2 2"/>',
	offCanvas: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m8 9 3 3-3 3"/>',
	postTitle: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
	postContent: '<path d="M17 6H3M21 12H3M15 18H3"/>',
	tag: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><path d="M7.5 7.5h.01"/>',
	archive: '<path d="M3 5h18"/><path d="M3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5"/><path d="M10 12h4"/>',
	breadcrumbs: '<path d="M3 12h.01"/><path d="m8 8 4 4-4 4"/><path d="m14 8 4 4-4 4"/>',
	grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
	cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
	cartPlus: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/><path d="M15 7h6M18 4v6"/>',
	basket: '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
	card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
	user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
	sort: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
	hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
	fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h6"/><path d="M8 13h8M8 17h5"/>',
	images: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/><path d="m21 17-3.5-3.5L11 20"/>',
	dollar: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
	star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
	box: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
	percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
	download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
	badge: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M8 12h.01M12 12h5"/>',
	pricing: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v6M14 8.5h-3a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3h-3"/><path d="M8 18h8"/>',
	toggle: '<rect x="2" y="6" width="20" height="12" rx="6"/><circle cx="16" cy="12" r="2.5"/>',
	megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
	pointer: '<path d="m4 4 7 17 2.5-7.5L21 11z"/>',
	contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z"/>',
};

export const EXTRA_ELEMENT_ICONS = {
	// BuddyPress.
	'bp-members': frame( SHAPES.users ),
	'bp-groups': frame( SHAPES.network ),
	'bp-profile-header': frame( SHAPES.profile ),
	'bp-activity': frame( SHAPES.activity ),
	'bp-notifications': frame( SHAPES.bell ),
	// myCRED.
	'mycred-balance': frame( SHAPES.coins ),
	'mycred-leaderboard': frame( SHAPES.trophy ),
	'mycred-badges': frame( SHAPES.award ),
	'mycred-ranks': frame( SHAPES.rank ),
	'mycred-history': frame( SHAPES.history ),
	'mycred-buy': frame( SHAPES.buyPoints ),
	// Extended.
	form: frame( SHAPES.form ),
	popup: frame( SHAPES.popup ),
	slider: frame( SHAPES.slider ),
	'off-canvas': frame( SHAPES.offCanvas ),
	// Theme builder.
	'post-title': frame( SHAPES.postTitle ),
	'post-content': frame( SHAPES.postContent ),
	'post-meta': frame( SHAPES.tag ),
	'author-box': frame( SHAPES.postTitle ),
	'post-toc': frame( SHAPES.postContent ),
	'wp-pages': frame( SHAPES.fileText ), // wee-patch-878
	'wp-archives': frame( SHAPES.archive ), // wee-patch-878
	'wp-categories': frame( SHAPES.hash ), // wee-patch-878
	'wp-recent-posts': frame( SHAPES.postContent ), // wee-patch-878
	'wp-recent-comments': frame( SHAPES.activity ), // wee-patch-878
	'wp-calendar': frame( SHAPES.history ), // wee-patch-878
	'wp-meta': frame( SHAPES.user ), // wee-patch-878
	'wp-rss': frame( SHAPES.megaphone ), // wee-patch-878
	'wp-custom-html': frame( SHAPES.postTitle ), // wee-patch-878
	'wp-sidebar': frame( SHAPES.offCanvas ), // wee-patch-878
	'wp-block': frame( SHAPES.box ), // wee-patch-878
	'wp-widget': frame( SHAPES.offCanvas ), // wee-patch-879
	'post-comments': frame( SHAPES.postContent ),
	'post-navigation': frame( SHAPES.breadcrumbs ),
	'archive-title': frame( SHAPES.archive ),
	breadcrumbs: frame( SHAPES.breadcrumbs ),
	'loop-grid': frame( SHAPES.grid ),
	'featured-image': frame( SHAPES.images ),
	// WooCommerce.
	'add-to-cart': frame( SHAPES.cartPlus ),
	cart: frame( SHAPES.cart ),
	checkout: frame( SHAPES.card ),
	'mini-cart': frame( SHAPES.basket ),
	'my-account': frame( SHAPES.user ),
	'catalog-ordering': frame( SHAPES.sort ),
	'result-count': frame( SHAPES.hash ),
	'product-loop': frame( SHAPES.grid ),
	'product-description': frame( SHAPES.fileText ),
	'product-images': frame( SHAPES.images ),
	'product-meta': frame( SHAPES.tag ),
	'product-price': frame( SHAPES.dollar ),
	'product-rating': frame( SHAPES.star ),
	'product-stock': frame( SHAPES.box ),
	'sale-badge': frame( SHAPES.percent ),
	// Easy Digital Downloads.
	'edd-account': frame( SHAPES.user ),
	'edd-buy': frame( SHAPES.download ),
	'edd-cart': frame( SHAPES.cart ),
	'edd-checkout': frame( SHAPES.card ),
	'edd-downloads': frame( SHAPES.box ),
	'edd-price': frame( SHAPES.dollar ),
};

// Core widgets that shared one generic icon.
export const CORE_ICON_OVERRIDES = {
	badge: frame( SHAPES.badge ),
	'pricing-plan': frame( SHAPES.pricing ),
	'pricing-toggle': frame( SHAPES.toggle ),
	'announcement-bar': frame( SHAPES.megaphone ),
	'custom-cursor': frame( SHAPES.pointer ),
	'color-scheme-toggle': frame( SHAPES.contrast ),
};
