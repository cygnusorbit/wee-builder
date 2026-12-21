/**
 * Icons for the Avada-parity widgets that used to share the container
 * fallback (alert ... stripe-button). Lucide-style 24x24 outlines
 * (https://lucide.dev, ISC licence, see LICENSE-lucide.txt). Keys are the
 * element types (Element::icon() defaults to the type).
 */
import { frame } from './extra-element-icons';

const SHAPES = {
	alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
	audio: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/>',
	dropcap: '<path d="M3 20 8 4l5 16"/><path d="M4.8 15h6.4"/><path d="M15 8h6M15 12h6M15 16h6"/>',
	person: '<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17a3.5 3.5 0 0 1 7 0"/><path d="M15 9h3M15 13h3"/>',
	popover: '<path d="M5 8h4l3-4 3 4h4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><path d="M8 13h8M8 16h5"/>',
	separator: '<path d="M2 9c2.5-3 4.5-3 7 0s4.5 3 7 0c1.7-1.9 3.4-2.5 6-1.5"/><path d="M2 17h20"/>',
	tagCloud: '<rect x="2" y="3" width="9" height="4" rx="2"/><rect x="13" y="3" width="9" height="4" rx="2"/><rect x="2" y="10" width="12" height="4" rx="2"/><rect x="16" y="10" width="6" height="4" rx="2"/><rect x="2" y="17" width="6" height="4" rx="2"/><rect x="10" y="17" width="12" height="4" rx="2"/>',
	taglineBox: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h7M6 14h5"/><rect x="15.5" y="9.5" width="3.5" height="5" rx="1"/>',
	counterCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9"/><path d="M9.5 10.5 11 9.5V15"/>',
	faq: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
	flipBox: '<rect x="3" y="5" width="12" height="14" rx="2"/><path d="m18 9 3 3-3 3"/><path d="M21 12h-4"/>',
	gallery: '<rect x="3" y="3" width="11" height="8" rx="1"/><rect x="16" y="3" width="5" height="8" rx="1"/><rect x="3" y="13" width="5" height="8" rx="1"/><rect x="10" y="13" width="11" height="8" rx="1"/>',
	modal: '<rect x="2" y="3" width="20" height="18" rx="2" stroke-opacity=".4"/><rect x="6" y="7" width="12" height="10" rx="1.5"/><path d="m14.5 9.5 1.5 1.5m0-1.5-1.5 1.5"/>',
	carousel: '<rect x="6" y="5" width="12" height="14" rx="2"/><path d="M2 9v6M22 9v6"/>',
	chart: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17V9"/>',
	login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
	map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
	pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
	instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
	portfolio: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/>',
	stripe: '<rect x="2" y="7" width="20" height="10" rx="5"/><path d="M12 9.5v5"/><path d="M13.8 10.8c-.4-.5-1-.8-1.8-.8-1 0-1.8.5-1.8 1.2 0 1.6 3.6.8 3.6 2.4 0 .7-.8 1.2-1.8 1.2-.8 0-1.4-.3-1.8-.8"/>',
};

export const AVADA_ELEMENT_ICONS = {
	alert: frame( SHAPES.alert ),
	audio: frame( SHAPES.audio ),
	dropcap: frame( SHAPES.dropcap ),
	person: frame( SHAPES.person ),
	popover: frame( SHAPES.popover ),
	'section-separator': frame( SHAPES.separator ),
	'tag-cloud': frame( SHAPES.tagCloud ),
	'tagline-box': frame( SHAPES.taglineBox ),
	'counter-circle': frame( SHAPES.counterCircle ),
	faq: frame( SHAPES.faq ),
	'flip-box': frame( SHAPES.flipBox ),
	gallery: frame( SHAPES.gallery ),
	modal: frame( SHAPES.modal ),
	carousel: frame( SHAPES.carousel ),
	chart: frame( SHAPES.chart ),
	'user-login': frame( SHAPES.login ),
	openstreetmap: frame( SHAPES.map ),
	'google-map': frame( SHAPES.pin ),
	instagram: frame( SHAPES.instagram ),
	portfolio: frame( SHAPES.portfolio ),
	'stripe-button': frame( SHAPES.stripe ),
};
