/**
 * Editor configuration: reads `window.weeEditorConfig` (printed by the PHP
 * editor page) and fills in safe defaults, so the editor and its tests never
 * see a missing key.
 */
import { sanitizeGlobalStyles, normalizeTheme } from '../globalStyles/model';

export const DEFAULT_BREAKPOINTS = Object.freeze( { tablet: 1024, mobile: 767 } );

export const DEFAULT_DEVICES = Object.freeze( [
	Object.freeze( { key: 'desktop', width: null, minWidth: 1024 } ),
	Object.freeze( { key: 'tablet', width: 768, minWidth: null } ),
	Object.freeze( { key: 'mobile', width: 375, minWidth: null } ),
] );

const DEFAULTS = {
	postId: 0,
	title: '',
	status: 'draft',
	restRoot: '/wp-json/',
	nonce: '',
	canvasUrl: '',
	exitUrl: '',
	optionsUrl: '',
	dashboardUrl: '',
	brand: { name: '', logoUrl: '', version: '' },
	viewUrl: '',
	tier: 'free',
	i18n: {},
	lock: { locked: false, name: '', takeOverUrl: '', interval: 60 },
	templates: { canUse: true },
	dynamicTags: [],
	nodeFeatures: [],
	documentSettings: null,
};

const str = ( value, fallback ) => ( typeof value === 'string' ? value : fallback );
const obj = ( value ) =>
	value && typeof value === 'object' && ! Array.isArray( value ) ? value : null;

/**
 * Select options as an ordered list of { value, label }. PHP may send an
 * object (`{ "1": "H1" }`) or a list (`[ { value, label } ]`); a list keeps
 * the order exactly, an object is read in JS key order.
 *
 * @param {*} options Raw options.
 * @return {Array<{value: string, label: string}>} Options.
 */
export function normalizeOptions( options ) {
	if ( Array.isArray( options ) ) {
		return options
			.map( ( o ) =>
				obj( o )
					? { value: String( o.value ?? '' ), label: String( o.label ?? o.value ?? '' ) }
					: { value: String( o ), label: String( o ) }
			);
	}
	const map = obj( options );
	return map
		? Object.keys( map ).map( ( k ) => ( { value: k, label: String( map[ k ] ) } ) )
		: [];
}

function normalizeField( field ) {
	const f = obj( field );
	if ( ! f || typeof f.key !== 'string' || typeof f.type !== 'string' ) {
		return null;
	}
	const out = { ...f, label: str( f.label, f.key ), tab: str( f.tab, 'content' ) };
	if ( f.type === 'select' ) {
		out.options = normalizeOptions( f.options );
	}
	if ( f.type === 'repeater' ) {
		// Item fields are normalized the same way; repeaters do not nest.
		out.item_schema = ( Array.isArray( f.item_schema ) ? f.item_schema : [] )
			.map( normalizeField )
			.filter( ( i ) => i && i.type !== 'repeater' );
		out.title_key = typeof f.title_key === 'string' ? f.title_key : '';
	}
	return out;
}

function normalizeManagedLabels( raw ) {
	const m = obj( raw ) || {};
	const out = {};
	Object.keys( m ).forEach( ( slug ) => {
		if ( typeof m[ slug ] === 'string' && m[ slug ] !== '' ) {
			out[ slug ] = m[ slug ];
		}
	} );
	return out;
}

function normalizeManaged( raw ) {
	const m = obj( raw ) || {};
	const out = {};
	Object.keys( m ).forEach( ( slug ) => {
		if ( typeof m[ slug ] === 'string' && m[ slug ] !== '' ) {
			out[ slug ] = m[ slug ];
		}
	} );
	return out;
}

/**
 * Global styles from the config: { data, theme, managed, canEdit } (Style\GlobalStyles).
 * `managed` maps a colour slug to a value set on the theme Options page (read-only here).
 *
 * @param {*} raw Raw globalStyles.
 * @return {Object} Normalized global styles.
 */
export function normalizeGlobalStyles( raw ) {
	const g = obj( raw ) || {};
	return {
		data: sanitizeGlobalStyles( g.data ),
		theme: normalizeTheme( g.theme ),
		managed: normalizeManaged( g.managed ),
		managedLabels: normalizeManagedLabels( g.managedLabels ),
		canEdit: g.canEdit === true,
		hasPrevious: g.hasPrevious === true,
		hasNext: g.hasNext === true,
	};
}

function normalizeElement( raw ) {
	const e = obj( raw );
	if ( ! e || typeof e.type !== 'string' || e.type === '' ) {
		return null;
	}
	const allowed = Array.isArray( e.allowedChildren )
		? e.allowedChildren.filter( ( t ) => typeof t === 'string' )
		: null;
	return {
		type: e.type,
		label: str( e.label, e.type ),
		category: str( e.category, 'basic' ),
		icon: str( e.icon, e.type ),
		allowedChildren: allowed,
		explicitParentOnly: e.explicitParentOnly === true,
		childWrapper: typeof e.childWrapper === 'string' ? e.childWrapper : null,
		defaults: obj( e.defaults ) ? { ...e.defaults } : {},
		schema: ( Array.isArray( e.schema ) ? e.schema : [] ).map( normalizeField ).filter( Boolean ),
		styleGroups: ( Array.isArray( e.styleGroups ) ? e.styleGroups : [] ).filter(
			( g ) => typeof g === 'string'
		),
	};
}

function normalizeDevices( devices ) {
	if ( ! Array.isArray( devices ) ) {
		return DEFAULT_DEVICES;
	}
	const known = DEFAULT_DEVICES.map( ( d ) => d.key );
	const list = devices
		.map( obj )
		.filter( ( d ) => d && known.includes( d.key ) )
		.map( ( d ) => ( {
			key: d.key,
			width: Number.isFinite( d.width ) ? d.width : null,
			minWidth: Number.isFinite( d.minWidth ) ? d.minWidth : null,
		} ) );
	return list.length === known.length ? list : DEFAULT_DEVICES;
}

/**
 * Post lock state (Admin\PostLock): { locked, name, takeOverUrl, interval }.
 *
 * @param {*} raw Raw lock.
 * @return {Object} Lock.
 */
export function normalizeLock( raw ) {
	const l = obj( raw ) || {};
	return {
		locked: l.locked === true,
		name: str( l.name, '' ),
		takeOverUrl: str( l.takeOverUrl, '' ),
		interval: Number.isInteger( l.interval ) && l.interval >= 15 ? l.interval : 60,
	};
}

/**
 * Dynamic tags an add-on offers: { slug, label, group, returns, args }.
 *
 * @param {*} raw Raw list.
 * @return {Array<Object>} Clean tags.
 */
export function normalizeDynamicTags( raw ) {
	return ( Array.isArray( raw ) ? raw : [] )
		.map( obj )
		.filter( ( t ) => t && typeof t.slug === 'string' && /^[a-z0-9_-]{1,40}$/.test( t.slug ) && typeof t.label === 'string' )
		.map( ( t ) => ( {
			slug: t.slug,
			label: t.label,
			group: str( t.group, '' ),
			returns: [ 'text', 'url', 'image' ].includes( t.returns ) ? t.returns : 'text',
			args: ( Array.isArray( t.args ) ? t.args : [] )
				.map( obj )
				.filter( ( a ) => a && typeof a.key === 'string' && typeof a.label === 'string' )
				.map( ( a ) => ( { key: a.key, label: a.label, placeholder: str( a.placeholder, '' ) } ) ),
		} ) );
}

/**
 * Add-on document settings: { title, fields, values } or null.
 *
 * @param {*} raw Raw value.
 * @return {Object|null} Settings.
 */
export function normalizeDocumentSettings( raw ) {
	const r = obj( raw );
	if ( ! r || ! Array.isArray( r.fields ) ) {
		return null;
	}
	const fields = r.fields
		.map( obj )
		.filter( ( f ) => f && typeof f.key === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,40}$/.test( f.key ) && [ 'text', 'number', 'select', 'toggle', 'widget' ].includes( f.type ) )
		.map( ( f ) => ( { ...f, label: str( f.label, '' ), help: str( f.help, '' ), options: f.type === 'select' ? normalizeOptions( f.options ) : undefined } ) );
	if ( ! fields.length ) {
		return null;
	}
	return { title: str( r.title, '' ), fields, values: { ...( obj( r.values ) || {} ) } };
}

/**
 * Full config with defaults.
 *
 * @param {*} raw Raw config (usually window.weeEditorConfig).
 * @return {Object} Config; `elementMap` maps type -> element.
 */
/**
 * Advanced-tab feature sections from PHP (Model\NodeFeatures): { key, label, fields }.
 *
 * @param {*} raw Raw value.
 * @return {Array<Object>} Clean sections.
 */
export function normalizeNodeFeatures( raw ) {
	return ( Array.isArray( raw ) ? raw : [] )
		.map( obj )
		.filter( ( s ) => s && typeof s.key === 'string' && Array.isArray( s.fields ) )
		.map( ( s ) => ( {
			key: s.key,
			label: str( s.label, s.key ),
			fields: s.fields.map( normalizeField ).filter( Boolean ),
		} ) )
		.filter( ( s ) => s.fields.length > 0 );
}

export function normalizeConfig( raw ) {
	const c = obj( raw ) || {};
	const elements = ( Array.isArray( c.elements ) ? c.elements : [] )
		.map( normalizeElement )
		.filter( Boolean );
	const elementMap = {};
	for ( const el of elements ) {
		if ( ! Object.prototype.hasOwnProperty.call( elementMap, el.type ) ) {
			elementMap[ el.type ] = el;
		}
	}
	const bp = obj( c.breakpoints ) || {};
	return {
		...DEFAULTS,
		postId: Number.isInteger( c.postId ) && c.postId > 0 ? c.postId : 0,
		title: str( c.title, DEFAULTS.title ),
		status: str( c.status, DEFAULTS.status ),
		restRoot: str( c.restRoot, DEFAULTS.restRoot ),
		nonce: str( c.nonce, DEFAULTS.nonce ),
		canvasUrl: str( c.canvasUrl, DEFAULTS.canvasUrl ),
		exitUrl: str( c.exitUrl, DEFAULTS.exitUrl ),
		optionsUrl: str( c.optionsUrl, DEFAULTS.optionsUrl ),
		dashboardUrl: str( c.dashboardUrl, DEFAULTS.dashboardUrl ),
		iconsUrl: str( c.iconsUrl, '' ), // wee-patch-1317
		customIcons: ( Array.isArray( c.customIcons ) ? c.customIcons : [] ).filter( ( s ) => s && Number.isInteger( s.id ) && Array.isArray( s.icons ) && s.icons.length ), // wee-patch-1318
		brand: {
			name: str( obj( c.brand )?.name, '' ),
			logoUrl: str( obj( c.brand )?.logoUrl, '' ),
			version: str( obj( c.brand )?.version, '' ),
		},
		viewUrl: str( c.viewUrl, DEFAULTS.viewUrl ),
		tier: c.tier === 'pro' ? 'pro' : 'free',
		i18n: obj( c.i18n ) || {},
		lock: normalizeLock( c.lock ),
		// Template library access (Rest\TemplatesController); the server checks again.
		templates: { canUse: ! ( obj( c.templates ) && c.templates.canUse === false ) },
		globalStyles: normalizeGlobalStyles( c.globalStyles ),
		dynamicTags: normalizeDynamicTags( c.dynamicTags ),
		nodeFeatures: normalizeNodeFeatures( c.nodeFeatures ),
		documentSettings: normalizeDocumentSettings( c.documentSettings ),
		breakpoints: {
			tablet: Number.isInteger( bp.tablet ) ? bp.tablet : DEFAULT_BREAKPOINTS.tablet,
			mobile: Number.isInteger( bp.mobile ) ? bp.mobile : DEFAULT_BREAKPOINTS.mobile,
		},
		devices: normalizeDevices( c.devices ),
		elements: Object.values( elementMap ),
		elementMap,
		presets: ( Array.isArray( c.presets ) ? c.presets : [] )
			.map( obj )
			.filter( ( p ) => p && typeof p.key === 'string' && Array.isArray( p.columns ) )
			.map( ( p ) => ( { key: p.key, label: str( p.label, p.key ), columns: p.columns.map( String ) } ) ),
	};
}

/**
 * Config from the page.
 *
 * @param {Object} [win] Window (default: the global one).
 * @return {Object} Config.
 */
export function readConfig( win ) {
	const w = win || ( typeof window !== 'undefined' ? window : {} );
	return normalizeConfig( w.weeEditorConfig );
}
