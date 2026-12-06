/**
 * Per-device style value access for the weeStyle attribute.
 *
 * Pure logic (readStyle, readInherited, writeStyle) works on plain objects and
 * never mutates its input. Only plain-object weeStyle values are read, using
 * own-property checks, like the compilers.
 */
import { useCallback, useMemo } from '@wordpress/element';
import { useDevice } from './useDevice';

const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

// Max-width cascade: a smaller device falls back to the larger ones.
const CASCADE = {
	desktop: [ 'desktop' ],
	tablet: [ 'tablet', 'desktop' ],
	mobile: [ 'mobile', 'tablet', 'desktop' ],
};

const FORBIDDEN_KEYS = [ '__proto__', 'constructor', 'prototype' ];

const hasOwn = ( obj, key ) => Object.prototype.hasOwnProperty.call( obj, key );

function isPlainObject( value ) {
	if ( value === null || typeof value !== 'object' || Array.isArray( value ) ) {
		return false;
	}
	const proto = Object.getPrototypeOf( value );
	return proto === Object.prototype || proto === null;
}

function isSafeProp( prop ) {
	return (
		typeof prop === 'string' &&
		prop !== '' &&
		! FORBIDDEN_KEYS.includes( prop )
	);
}

function isKnownDevice( device ) {
	return typeof device === 'string' && DEVICES.includes( device );
}

function isEmptyValue( value ) {
	return value === undefined || value === null || value === '';
}

/**
 * Value stored for exactly this device and property.
 *
 * @param {*}      weeStyle Raw weeStyle attribute.
 * @param {string} device   'desktop' | 'tablet' | 'mobile'.
 * @param {string} prop     Style property (camelCase).
 * @return {*} Stored value or undefined.
 */
export function readStyle( weeStyle, device, prop ) {
	if (
		! isPlainObject( weeStyle ) ||
		! isKnownDevice( device ) ||
		! isSafeProp( prop ) ||
		! hasOwn( weeStyle, device ) ||
		! isPlainObject( weeStyle[ device ] ) ||
		! hasOwn( weeStyle[ device ], prop )
	) {
		return undefined;
	}
	return weeStyle[ device ][ prop ];
}

/**
 * Effective value for a device: its own value, else the next larger device
 * (mobile: tablet then desktop; tablet: desktop).
 *
 * @param {*}      weeStyle Raw weeStyle attribute.
 * @param {string} device   'desktop' | 'tablet' | 'mobile'.
 * @param {string} prop     Style property (camelCase).
 * @return {*} Inherited value or undefined.
 */
export function readInherited( weeStyle, device, prop ) {
	if ( ! isKnownDevice( device ) ) {
		return undefined;
	}
	for ( const source of CASCADE[ device ] ) {
		const value = readStyle( weeStyle, source, prop );
		if ( ! isEmptyValue( value ) ) {
			return value;
		}
	}
	return undefined;
}

function copyPlain( source ) {
	const out = {};
	for ( const key of Object.keys( source ) ) {
		if ( key !== '__proto__' ) {
			out[ key ] = source[ key ];
		}
	}
	return out;
}

/**
 * Immutable write. Returns the new weeStyle, or null when there is nothing to
 * write (unknown device, unsafe property name, or removing a key that is not
 * set). Empty values ('' / undefined / null) remove the key, and an emptied
 * device object is removed too. Top-level entries that are not plain objects
 * are dropped from the result.
 *
 * @param {*}      weeStyle Raw weeStyle attribute (never mutated).
 * @param {string} device   'desktop' | 'tablet' | 'mobile'.
 * @param {string} prop     Style property (camelCase).
 * @param {*}      value    New value, or an empty value to remove.
 * @return {Object|null} New weeStyle or null.
 */
export function writeStyle( weeStyle, device, prop, value ) {
	if ( ! isKnownDevice( device ) || ! isSafeProp( prop ) ) {
		return null;
	}
	const removing = isEmptyValue( value );
	if ( removing && readStyle( weeStyle, device, prop ) === undefined ) {
		return null;
	}

	const next = {};
	if ( isPlainObject( weeStyle ) ) {
		for ( const key of Object.keys( weeStyle ) ) {
			if ( key !== '__proto__' && isPlainObject( weeStyle[ key ] ) ) {
				next[ key ] = copyPlain( weeStyle[ key ] );
			}
		}
	}

	const bucket = hasOwn( next, device ) ? next[ device ] : {};
	if ( removing ) {
		delete bucket[ prop ];
	} else {
		bucket[ prop ] = value;
	}

	if ( Object.keys( bucket ).length === 0 ) {
		delete next[ device ];
	} else {
		next[ device ] = bucket;
	}
	return next;
}

/**
 * Hook: read and write style values for the current editor device.
 *
 * @param {Object}   attributes    Block attributes.
 * @param {Function} setAttributes Block setAttributes.
 * @return {{get: Function, inherited: Function, set: Function, clear: Function}} API.
 */
export function useStyleValue( attributes, setAttributes ) {
	const device = useDevice();
	const weeStyle =
		attributes && typeof attributes === 'object'
			? attributes.weeStyle
			: undefined;

	const get = useCallback(
		( prop ) => readStyle( weeStyle, device, prop ),
		[ weeStyle, device ]
	);
	const inherited = useCallback(
		( prop ) => readInherited( weeStyle, device, prop ),
		[ weeStyle, device ]
	);
	const set = useCallback(
		( prop, value ) => {
			const next = writeStyle( weeStyle, device, prop, value );
			if ( next && typeof setAttributes === 'function' ) {
				setAttributes( { weeStyle: next } );
			}
		},
		[ weeStyle, device, setAttributes ]
	);
	const clear = useCallback( ( prop ) => set( prop, undefined ), [ set ] );

	return useMemo(
		() => ( { get, inherited, set, clear } ),
		[ get, inherited, set, clear ]
	);
}
