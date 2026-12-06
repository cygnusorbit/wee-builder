/**
 * Fit the device frame into the canvas area (P5).
 *
 * When the canvas area is narrower than the width a device needs (desktop:
 * its minWidth, 1025px; tablet/mobile: their width), the frame keeps that
 * width inside and is shown scaled down with a CSS transform, so the page
 * still lays out as on that device and the editor never scrolls sideways.
 * Otherwise everything stays 1:1.
 *
 * The iframe stays interactive: the browser maps pointer events into a
 * transformed iframe by itself, and everything measured inside the canvas
 * (node rects, drag points, column resize) stays in canvas pixels. Only
 * points that cross the iframe border are converted here:
 *   - hostToFrame(): editor pointer -> canvas point (drags from the panel);
 *   - frameToHost(): canvas point -> editor point (context menu position).
 * All functions are pure.
 */

// Never shrink below this (the page would be unreadable anyway).
export const MIN_SCALE = 0.25;

/**
 * @param {number} available Width of the canvas area (px).
 * @param {number} needed    Width the device needs (px).
 * @return {number} Scale in (MIN_SCALE, 1]; 1 when it fits or is unknown.
 */
export function fitScale( available, needed ) {
	const a = Number( available );
	const n = Number( needed );
	if ( ! ( a > 0 ) || ! ( n > 0 ) || a >= n ) {
		return 1;
	}
	return Math.max( MIN_SCALE, Math.floor( ( a / n ) * 10000 ) / 10000 );
}

/**
 * @param {Object} point { x, y } in editor (host) client coordinates.
 * @param {Object} rect  The iframe's getBoundingClientRect() (scaled box).
 * @param {number} scale Frame scale.
 * @return {Object} { x, y } in canvas (iframe viewport) coordinates.
 */
export function hostToFrame( point, rect, scale ) {
	const s = scale > 0 ? scale : 1;
	return { x: ( point.x - ( rect.left || 0 ) ) / s, y: ( point.y - ( rect.top || 0 ) ) / s };
}

/**
 * @param {Object} point { x, y } in canvas (iframe viewport) coordinates.
 * @param {Object} rect  The iframe's getBoundingClientRect() (scaled box).
 * @param {number} scale Frame scale.
 * @return {Object} { x, y } in editor (host) client coordinates.
 */
export function frameToHost( point, rect, scale ) {
	const s = scale > 0 ? scale : 1;
	return { x: ( rect.left || 0 ) + ( Number( point.x ) || 0 ) * s, y: ( rect.top || 0 ) + ( Number( point.y ) || 0 ) * s };
}

/**
 * Width a device needs: its fixed width, else its minWidth.
 *
 * @param {Object[]} devices Config devices.
 * @param {string}   device  Device key.
 * @return {number} px (0 = unknown device).
 */
export function deviceWidth( devices, device ) {
	const d = ( devices || [] ).find( ( x ) => x.key === device );
	if ( ! d ) {
		return 0;
	}
	return Number( d.width ) || Number( d.minWidth ) || 1024;
}

/**
 * Inline styles for the frame and the iframe.
 *
 * @param {Object}   base      frameStyle() for the device (1:1 layout).
 * @param {number}   needed    deviceWidth().
 * @param {Object}   available { width, height } of the canvas area (px).
 * @return {Object} { scale, frame, iframe } (iframe = null at 1:1).
 */
export function frameLayout( base, needed, available ) {
	const a = available || {};
	const scale = fitScale( a.width, needed );
	if ( scale === 1 ) {
		return { scale, frame: base, iframe: null };
	}
	const height = Math.max( 200, Number( a.height ) || 0 );
	return {
		scale,
		// The visible (scaled) box: exactly the canvas width, so no sideways scroll.
		frame: { width: Math.floor( needed * scale ) + 'px', height: height + 'px', minWidth: 0, maxWidth: 'none', overflow: 'hidden' },
		// The real layout box: the device width, as tall as the visible box once scaled.
		iframe: {
			width: needed + 'px',
			height: Math.ceil( height / scale ) + 'px',
			minHeight: 0,
			transform: 'scale(' + scale + ')',
			WebkitTransform: 'scale(' + scale + ')',
			transformOrigin: '0 0',
			WebkitTransformOrigin: '0 0',
		},
	};
}
