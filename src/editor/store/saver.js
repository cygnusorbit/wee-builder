/**
 * Saving the document: one request at a time. The revision at the start of
 * a save is passed to markSaved, so edits made while saving keep the
 * document dirty (and autosave saves again).
 */
import { __ } from '@wordpress/i18n';
import { setSaving, markSaved, setPostStatus, toast } from './actions';

const LOCKED_MESSAGE = () => __( 'Someone else is editing this page. Take over to save your changes.', 'wee-builder' );

/**
 * @param {Object} options
 * @param {Object} options.store  Store.
 * @param {Object} options.api    Api (saveDocument).
 * @param {number} options.postId Post id.
 * @param {Function} [options.isBlocked] () => boolean; true while another user
 *                                       holds the post lock: nothing is sent.
 * @param {Function} [options.onLocked]  ( lockState ) => void, called when the
 *                                       server refuses a save (409 wee_builder_locked).
 * @return {Function} save(): Promise<boolean> (true when saved).
 */
export function createSaver( { store, api, postId, isBlocked, onLocked } ) {
	let inFlight = null;

	return function save( options ) {
		// Publish / Save Draft: 'publish' or 'draft' (anything else is a plain save).
		const status = options && ( options.status === 'publish' || options.status === 'draft' ) ? options.status : undefined;
		if ( inFlight ) {
			return status ? inFlight.then( () => save( options ) ) : inFlight;
		}
		if ( typeof isBlocked === 'function' && isBlocked() ) {
			store.dispatch( toast( LOCKED_MESSAGE(), 'error' ) );
			return Promise.resolve( false );
		}
		const { tree, revision } = store.getState();
		store.dispatch( setSaving( true ) );
		let request;
		try {
			request = Promise.resolve( status ? api.saveDocument( postId, tree, status ) : api.saveDocument( postId, tree ) );
		} catch ( error ) {
			request = Promise.reject( error );
		}
		inFlight = request
			.then( ( response ) => {
				if ( response && typeof response.status === 'string' && response.status ) {
					store.dispatch( setPostStatus( response.status, response.viewUrl ) );
				}
				store.dispatch( markSaved( revision, response && response.tree ) );
				return true;
			} )
			.catch( ( error ) => {
				if ( error && error.code === 'wee_builder_locked' && typeof onLocked === 'function' ) {
					onLocked( error.data && error.data.lock );
				}
				const message = ( error && error.message ) || __( 'The page could not be saved.', 'wee-builder' );
				store.dispatch( setSaving( false, message ) );
				store.dispatch( toast( message, 'error' ) );
				return false;
			} )
			.finally( () => {
				inFlight = null;
			} );
		return inFlight;
	};
}
