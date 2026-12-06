/**
 * Debounced canvas rendering: schedule( tree ) asks the server for the
 * editor-mode HTML RENDER_MS after the last call. Only the newest request's
 * answer is applied (older answers that arrive late are dropped).
 */
import { debounce } from '../support/debounce';

export const RENDER_MS = 150;

/**
 * @param {Object}   options
 * @param {Function} options.render  ( tree ) => Promise<{html, css}>.
 * @param {Function} options.apply   ( { html, css } ) => void.
 * @param {Function} [options.onError] ( error ) => void.
 * @param {Function} [options.onBusy]  ( busy: boolean ) => void.
 * @param {number}   [options.delay]   Delay in ms.
 * @return {{schedule: Function, cancel: Function}} Scheduler.
 */
export function createRenderScheduler( { render, apply, onError = () => {}, onBusy = () => {}, delay = RENDER_MS } ) {
	let seq = 0;
	let stopped = false;

	const run = ( tree ) => {
		const mine = ++seq;
		onBusy( true );
		let request;
		try {
			request = Promise.resolve( render( tree ) );
		} catch ( error ) {
			request = Promise.reject( error );
		}
		return request
			.then( ( result ) => {
				if ( stopped || mine !== seq ) {
					return;
				}
				apply( {
					html: result && typeof result.html === 'string' ? result.html : '',
					css: result && typeof result.css === 'string' ? result.css : '',
				} );
				onBusy( false );
			} )
			.catch( ( error ) => {
				if ( ! stopped && mine === seq ) {
					onBusy( false );
					onError( error );
				}
			} );
	};

	const later = debounce( run, delay );

	return {
		schedule: ( tree ) => later( tree ),
		flush: () => later.flush(),
		cancel() {
			stopped = true;
			later.cancel();
		},
	};
}
