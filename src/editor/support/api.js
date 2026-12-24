/**
 * Network access for the builder, in one place.
 *
 * createApi( fetcher ) returns the calls the editor needs. `fetcher` has the
 * shape of WordPress's apiFetch ( options ) => Promise; when it is omitted,
 * the `wp.apiFetch` global (the `wp-api-fetch` script, which also sends the
 * X-WP-Nonce header) is used at call time. Tests pass a fake fetcher, so
 * nothing here needs @wordpress/api-fetch installed.
 */

export const NAMESPACE = 'wee-builder/v1';

/**
 * REST path of a post's document.
 *
 * @param {*} id Post id.
 * @return {string} Path.
 */
export function documentPath( id ) {
	const n = Number( id );
	if ( ! Number.isInteger( n ) || n < 1 ) {
		throw new RangeError( 'Invalid post id' );
	}
	return '/' + NAMESPACE + '/document/' + n;
}

/**
 * REST path of the template library, or of one saved template.
 *
 * @param {*} [id] Template id.
 * @return {string} Path.
 */
export function templatesPath( id ) {
	if ( id === undefined ) {
		return '/' + NAMESPACE + '/templates';
	}
	const n = Number( id );
	if ( ! Number.isInteger( n ) || n < 1 ) {
		throw new RangeError( 'Invalid template id' );
	}
	return '/' + NAMESPACE + '/templates/' + n;
}

function globalFetcher() {
	const wp = typeof window !== 'undefined' ? window.wp : undefined;
	if ( ! wp || typeof wp.apiFetch !== 'function' ) {
		throw new Error( 'wp.apiFetch is not available' );
	}
	return wp.apiFetch;
}

/**
 * @param {Function} [fetcher] apiFetch-like function.
 * @return {{getDocument: Function, saveDocument: Function, renderDocument: Function}} API.
 */
export function createApi( fetcher ) {
	const call = ( build ) =>
		Promise.resolve().then( () => {
			const fn = typeof fetcher === 'function' ? fetcher : globalFetcher();
			return fn( build() );
		} );

	return {
		/**
		 * @param {number} id Post id.
		 * @return {Promise<{tree: Object, nonce?: string}>} Response.
		 */
		getDocument( id ) {
			return call( () => ( { path: documentPath( id ), method: 'GET' } ) );
		},

		/**
		 * @param {number} id   Post id.
		 * @param {Object} tree Document tree.
		 * @return {Promise<{tree: Object, html_length: number, saved: boolean}>} Response.
		 */
		saveDocument( id, tree, status ) {
			return call( () => ( {
				path: documentPath( id ),
				method: 'POST',
				data: status ? { tree, status } : { tree },
			} ) );
		},

		/**
		 * Refresh the post lock (Admin\PostLock): never takes another user's lock.
		 *
		 * @param {number} id Post id.
		 * @return {Promise<{locked: boolean, name: string, takeOverUrl: string, interval: number}>} Lock state.
		 */
		refreshLock( id ) {
			return call( () => {
				documentPath( id );
				return { path: '/' + NAMESPACE + '/lock/' + Number( id ), method: 'POST' };
			} );
		},

		/**
		 * Editor-mode HTML and CSS of an unsaved tree (for the canvas).
		 *
		 * @param {number} id             Post id.
		 * @param {Object} tree           Document tree.
		 * @param {Object} [globalStyles] Unsaved global styles to preview (the CSS uses them).
		 * @return {Promise<{html: string, css: string}>} Response.
		 */
		renderDocument( id, tree, globalStyles ) {
			return call( () => {
				documentPath( id );
				const data = { post_id: Number( id ), tree };
				if ( globalStyles && typeof globalStyles === 'object' ) {
					data.global_styles = globalStyles;
				}
				return {
					path: '/' + NAMESPACE + '/render',
					method: 'POST',
					data,
				};
			} );
		},

		/**
		 * Site-wide global styles (GET /global-styles).
		 *
		 * @return {Promise<{data: Object, theme: Object, defaults: Object}>} Response.
		 */
		getGlobalStyles() {
			return call( () => ( { path: '/' + NAMESPACE + '/global-styles', method: 'GET' } ) );
		},

		/**
		 * Save the global styles (POST /global-styles, needs edit_theme_options).
		 *
		 * @param {Object} data Tokens.
		 * @return {Promise<{data: Object, saved: boolean}>} Response with the stored tokens.
		 */
		saveGlobalStyles( data ) {
			return call( () => ( { path: '/' + NAMESPACE + '/global-styles', method: 'POST', data: { data } } ) );
		},

		/**
		 * Save an element's settings as the default of its type (POST /element-defaults, needs edit_theme_options).
		 *
		 * @param {string} type Element type.
		 * @param {Object} data { content, style, advanced }.
		 * @return {Promise<{saved: boolean, type: string, data: Object}>} Response.
		 */
		saveElementDefault( type, data ) {
			return call( () => ( { path: '/' + NAMESPACE + '/element-defaults', method: 'POST', data: { type, data } } ) );
		},

		/**
		 * Undo the last global styles save (POST /global-styles/revert, P5).
		 *
		 * @return {Promise<{data: Object, reverted: boolean, hasPrevious: boolean}>} Response.
		 */
		revertGlobalStyles() {
			return call( () => ( { path: '/' + NAMESPACE + '/global-styles/revert', method: 'POST' } ) );
		},

		/**
		 * Bring back the global styles save that was undone last.
		 *
		 * @return {Promise<{data: Object, redone: boolean, hasPrevious: boolean, hasNext: boolean}>} Response.
		 */
		redoGlobalStyles() {
			return call( () => ( { path: '/' + NAMESPACE + '/global-styles/redo', method: 'POST' } ) );
		},

		/**
		 * Save the add-on settings of a document (POST /document-settings/<id>).
		 *
		 * @param {number} id     Post id.
		 * @param {Object} values Field values.
		 * @return {Promise<{settings: Object}>} Response with the refreshed settings.
		 */
		saveDocumentSettings( id, values ) {
			return call( () => {
				documentPath( id );
				return { path: '/' + NAMESPACE + '/document-settings/' + Number( id ), method: 'POST', data: { values } };
			} );
		},

		/**
		 * Template library (GET /templates): saved templates (no trees) and
		 * the read-only starters (with trees).
		 *
		 * @return {Promise<{templates: Object[], starters: Object[]}>} Response.
		 */
		listTemplates() {
			return call( () => ( { path: templatesPath(), method: 'GET' } ) );
		},

		/**
		 * One saved template with its tree (GET /templates/<id>).
		 *
		 * @param {number} id Template id.
		 * @return {Promise<{template: Object}>} Response.
		 */
		getTemplate( id ) {
			return call( () => ( { path: templatesPath( id ), method: 'GET' } ) );
		},

		/**
		 * Save a template (POST /templates).
		 *
		 * @param {Object} template { title, kind ('section'|'page'), tree }.
		 * @return {Promise<{template: Object}>} Response with the stored template.
		 */
		saveTemplate( template ) {
			return call( () => ( {
				path: templatesPath(),
				method: 'POST',
				data: { title: template.title, kind: template.kind || 'section', tree: template.tree },
			} ) );
		},

		/**
		 * Delete a saved template (DELETE /templates/<id>).
		 *
		 * @param {number} id Template id.
		 * @return {Promise<{deleted: boolean, id: number}>} Response.
		 */
		deleteTemplate( id ) {
			return call( () => ( { path: templatesPath( id ), method: 'DELETE' } ) );
		},
	};
}

export default createApi;
