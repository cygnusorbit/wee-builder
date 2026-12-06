/**
 * A small store for the template library (Elements > Templates):
 * { status: 'idle'|'loading'|'ready'|'error', templates, starters, error }.
 *
 * - load( force ) fetches GET /templates once (again with force);
 * - fetchTree( template ) resolves the template with its tree (starters
 *   already carry it; saved ones are read with GET /templates/<id>);
 * - save( { title, kind, tree } ) creates one and puts it first in the list;
 * - remove( id ) deletes one and drops it from the list.
 *
 * Kept apart from the document store: the library is not part of the page
 * and not in the page's undo history.
 */

const list = ( v ) => ( Array.isArray( v ) ? v : [] );
const message = ( error ) => ( error && error.message ) || 'error';

/**
 * @param {Object} options
 * @param {Object} options.api Api with listTemplates, getTemplate, saveTemplate, deleteTemplate.
 * @return {Object} Store.
 */
export function createTemplatesStore( { api } ) {
	let state = { status: 'idle', templates: [], starters: [], error: null };
	let pending = null;
	const listeners = new Set();

	const set = ( patch ) => {
		state = { ...state, ...patch };
		listeners.forEach( ( l ) => l( state ) );
	};

	const summary = ( t ) => {
		const { tree, ...rest } = t; // eslint-disable-line no-unused-vars
		return rest;
	};

	return {
		getState: () => state,
		subscribe( listener ) {
			listeners.add( listener );
			return () => listeners.delete( listener );
		},
		load( force ) {
			if ( pending ) {
				return pending;
			}
			if ( state.status === 'ready' && ! force ) {
				return Promise.resolve( state );
			}
			set( { status: 'loading', error: null } );
			pending = Promise.resolve()
				.then( () => api.listTemplates() )
				.then(
					( response ) => {
						set( {
							status: 'ready',
							templates: list( response && response.templates ),
							starters: list( response && response.starters ),
						} );
						return state;
					},
					( error ) => {
						set( { status: 'error', error: message( error ) } );
						return state;
					}
				)
				.then( ( result ) => {
					pending = null;
					return result;
				} );
			return pending;
		},
		fetchTree( template ) {
			if ( template && template.tree ) {
				return Promise.resolve( template );
			}
			return Promise.resolve()
				.then( () => api.getTemplate( template.id ) )
				.then( ( response ) => ( response && response.template ) || null );
		},
		save( template ) {
			return Promise.resolve()
				.then( () => api.saveTemplate( template ) )
				.then( ( response ) => {
					const saved = response && response.template;
					if ( ! saved ) {
						throw new Error( 'No template in the response' );
					}
					set( { templates: [ summary( saved ), ...state.templates.filter( ( t ) => t.id !== saved.id ) ] } );
					return saved;
				} );
		},
		remove( id ) {
			return Promise.resolve()
				.then( () => api.deleteTemplate( id ) )
				.then( () => {
					set( { templates: state.templates.filter( ( t ) => t.id !== id ) } );
					return true;
				} );
		},
	};
}
