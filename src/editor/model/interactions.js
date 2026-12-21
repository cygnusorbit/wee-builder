/**
 * Element interactions (Elementor-style): `advanced.interactions` is a list of
 * { trigger, effect, type, direction?, repeat?, times?, replay?, duration, delay,
 * start, end, relative, easing, devices, custom? }. These rules mirror
 * src/Model/Interactions.php; tests/fixtures/model/interactions-cases.json
 * holds the shared cases.
 */

export const MAX_INTERACTIONS = 8;
export const TRIGGERS = [ 'load', 'view', 'scroll', 'hover', 'click' ];
export const EFFECTS = [ 'fade', 'slide', 'scale', 'custom' ];
export const DIRECTIONS = [ 'top', 'bottom', 'left', 'right' ];
export const EASINGS = [ 'easeIn', 'easeInOut', 'easeOut', 'backIn', 'backInOut', 'backOut', 'linear' ];
export const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

/** Custom effect properties: [ min, max ]. */
export const CUSTOM = {
	opacity: [ 0, 100 ],
	scaleX: [ -10, 10 ],
	scaleY: [ -10, 10 ],
	moveX: [ -5000, 5000 ],
	moveY: [ -5000, 5000 ],
	moveZ: [ -5000, 5000 ],
	rotateX: [ -3600, 3600 ],
	rotateY: [ -3600, 3600 ],
	rotateZ: [ -3600, 3600 ],
	skewX: [ -180, 180 ],
	skewY: [ -180, 180 ],
};

const pick = ( v, allowed, fallback ) => ( typeof v === 'string' && allowed.includes( v ) ? v : fallback );

function num( v, min, max ) {
	if ( typeof v === 'boolean' || v === null || v === '' || v === undefined || Array.isArray( v ) ) {
		return null;
	}
	const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number( v ) : NaN;
	if ( ! Number.isFinite( n ) || n < min || n > max ) {
		return null;
	}
	return Math.round( n * 1000 ) / 1000;
}

const whole = ( v, min, max ) => {
	const n = num( v, min, max );
	return n === null ? null : Math.round( n );
};

function cleanDevices( raw ) {
	const list = Array.isArray( raw ) ? DEVICES.filter( ( d ) => raw.includes( d ) ) : [];
	return list.length ? list : [ ...DEVICES ];
}

function cleanCustom( raw ) {
	if ( ! raw || typeof raw !== 'object' || Array.isArray( raw ) ) {
		return {};
	}
	const out = {};
	for ( const side of [ 'from', 'to' ] ) {
		const part = {};
		const src = raw[ side ];
		if ( src && typeof src === 'object' && ! Array.isArray( src ) ) {
			for ( const [ key, [ min, max ] ] of Object.entries( CUSTOM ) ) {
				const n = num( src[ key ], min, max );
				if ( n !== null ) {
					part[ key ] = n;
				}
			}
		}
		if ( Object.keys( part ).length ) {
			out[ side ] = part;
		}
	}
	return out;
}

/** One interaction, cleaned (key order matches the PHP side). */
export function cleanInteraction( raw ) {
	const r = raw && typeof raw === 'object' && ! Array.isArray( raw ) ? raw : {};
	const trigger = pick( r.trigger, TRIGGERS, 'load' );
	const effect = pick( r.effect, EFFECTS, 'fade' );
	const out = { trigger, effect };

	if ( effect !== 'custom' ) {
		out.type = pick( r.type, [ 'in', 'out' ], 'in' );
		const dir = pick( r.direction, DIRECTIONS, '' );
		if ( dir ) {
			out.direction = dir;
		}
	} else {
		out.type = 'in';
	}

	if ( trigger === 'scroll' ) {
		out.start = whole( r.start, 0, 100 ) ?? 85;
		out.end = whole( r.end, 0, 100 ) ?? 15;
		out.relative = pick( r.relative, [ 'viewport', 'page' ], 'viewport' );
	} else {
		const repeat = pick( r.repeat, [ 'times', 'loop' ], '' );
		if ( repeat ) {
			out.repeat = repeat;
			if ( repeat === 'times' ) {
				out.times = whole( r.times, 1, 20 ) ?? 1;
			}
		}
		if ( trigger === 'view' && r.replay === true ) {
			out.replay = true;
		}
		out.duration = whole( r.duration, 0, 10000 ) ?? 600;
		out.delay = whole( r.delay, 0, 10000 ) ?? 0;
	}

	out.easing = pick( r.easing, EASINGS, 'easeIn' );
	out.devices = cleanDevices( r.devices );

	if ( effect === 'custom' ) {
		const custom = cleanCustom( r.custom );
		if ( Object.keys( custom ).length ) {
			out.custom = custom;
		}
	}
	if ( r.off === true ) {
		out.off = true;
	}
	return out;
}

/** A list, at most MAX_INTERACTIONS clean items. */
export function cleanInteractions( raw ) {
	if ( ! Array.isArray( raw ) ) {
		return [];
	}
	return raw
		.filter( ( i ) => i && typeof i === 'object' && ! Array.isArray( i ) )
		.slice( 0, MAX_INTERACTIONS )
		.map( cleanInteraction );
}

export const defaultInteraction = () => cleanInteraction( {} );

/** wee-patch-314: older Motion (fx) kinds that can be switched off, with the fx keys of each. */
export const FX_MOTION = {
	animIn: [ 'animIn', 'animDelay', 'animDuration', 'animStagger', 'animRepeat' ],
	textReveal: [ 'textReveal' ],
	hoverFx: [ 'hoverFx' ],
	parallax: [ 'parallax' ],
};
export const MOTION_FX_KEYS = Object.values( FX_MOTION ).flat();

/** advanced.fxOff: known kinds, canonical order (same as PHP). */
export function cleanFxOff( raw ) {
	return Array.isArray( raw ) ? Object.keys( FX_MOTION ).filter( ( k ) => raw.includes( k ) ) : [];
}

/** Elementor's row label: "On scroll into view: Fade in". */
export const TRIGGER_LABELS = {
	load: 'On page load',
	view: 'On scroll into view',
	scroll: 'On scroll',
	hover: 'On hover',
	click: 'On click',
};

export const EFFECT_LABELS = { fade: 'Fade', slide: 'Slide', scale: 'Scale', custom: 'Custom' };

export function interactionLabel( ix ) {
	const effect = EFFECT_LABELS[ ix.effect ] || 'Fade';
	const what = ix.effect === 'custom' ? effect : `${ effect } ${ ix.type === 'out' ? 'out' : 'in' }`;
	return `${ TRIGGER_LABELS[ ix.trigger ] || TRIGGER_LABELS.load }: ${ what }`;
}
