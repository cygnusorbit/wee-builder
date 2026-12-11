/**
 * Keeps an item popover (.wee-tf__pop) on screen. It is position:fixed so the
 * scrolling panel cannot clip it; it opens below its row and flips above (or
 * is clamped) when there is no room underneath.
 */
import { useLayoutEffect, useEffect } from '@wordpress/element';

export function usePopPlace( root, open ) {
	const place = () => {
		const li = root.current && root.current.querySelector( '.wee-tf__item.is-open' );
		const pop = li && li.querySelector( '.wee-tf__pop' );
		const tag = li && li.querySelector( '.wee-tf__tag' );
		if ( ! pop || ! tag ) {
			return;
		}
		const r = tag.getBoundingClientRect();
		const h = pop.offsetHeight;
		const vh = window.innerHeight;
		let top = r.bottom + 4;
		if ( top + h > vh ) {
			top = r.top - 4 - h >= 8 ? r.top - 4 - h : Math.max( 8, vh - 8 - h );
		}
		pop.style.left = Math.round( r.left ) + 'px';
		pop.style.top = Math.round( top ) + 'px';
	};
	useLayoutEffect( place );
	// When a popover opens near the bottom, scroll the panel up (as Elementor
	// does, using the spare space at the end of the panel) so it opens below.
	useLayoutEffect( () => {
		const li = open >= 0 && root.current && root.current.querySelector( '.wee-tf__item.is-open' );
		const pop = li && li.querySelector( '.wee-tf__pop' );
		const tag = li && li.querySelector( '.wee-tf__tag' );
		const scroller = li && li.closest( '.wee-panel__body' );
		if ( ! pop || ! tag || ! scroller ) {
			return undefined;
		}
		const adjust = () => {
			const deficit = tag.getBoundingClientRect().bottom + 4 + pop.offsetHeight - ( window.innerHeight - 8 );
			if ( deficit > 0 ) {
				scroller.scrollTop += Math.ceil( deficit ) + 1;
			}
			place();
		};
		adjust();
		// Sections animate open, so rows move and the scroll range grows a moment later.
		const timers = [ 60, 160, 300, 500, 800 ].map( ( ms ) => window.setTimeout( adjust, ms ) );
		return () => timers.forEach( ( t ) => window.clearTimeout( t ) );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- only when it opens.
	}, [ open ] );
	useEffect( () => {
		if ( open < 0 ) {
			return undefined;
		}
		window.addEventListener( 'resize', place );
		document.addEventListener( 'scroll', place, true );
		return () => {
			window.removeEventListener( 'resize', place );
			document.removeEventListener( 'scroll', place, true );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- place only reads refs.
	}, [ open ] );
}

export default usePopPlace;
