/**
 * Insert and delete for the template library UI. Insert puts the template's
 * containers after the selected node's top-level container, or at the end of
 * the page (the layout-preset rule), with fresh ids, in one undo step.
 * Delete asks first (ConfirmDialog, owned by the caller through `confirm`).
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useDispatch, useStore } from '../../store/context';
import { insertMany, toast } from '../../store/actions';
import { templateNodes, insertIndex } from '../../templates/model';
import { MAX_FILE_SIZE, parseTemplateFile, countNodes, readFileText, downloadTemplate } from '../../templates/file';

export function useTemplateActions( library ) {
	const dispatch = useDispatch();
	const store = useStore();
	const [ busy, setBusy ] = useState( false );
	const [ confirm, setConfirm ] = useState( null );

	const insert = ( template, done ) => {
		setBusy( true );
		library.store.fetchTree( template ).then(
			( full ) => {
				setBusy( false );
				const nodes = templateNodes( full );
				const before = store.getState();
				if ( nodes.length ) {
					dispatch( insertMany( null, insertIndex( before.tree, before.selectedId ), nodes ) );
				}
				if ( ! nodes.length || store.getState().tree === before.tree ) {
					dispatch( toast( __( 'This template cannot be inserted here.', 'wee-builder' ), 'error' ) );
					return;
				}
				dispatch( toast( sprintf( /* translators: %s: template name */ __( '"%s" inserted.', 'wee-builder' ), template.title ), 'success' ) );
				if ( typeof done === 'function' ) {
					done();
				}
			},
			() => {
				setBusy( false );
				dispatch( toast( __( 'The template could not be loaded.', 'wee-builder' ), 'error' ) );
			}
		);
	};

	const remove = () => {
		const template = confirm;
		setBusy( true );
		library.store.remove( template.id ).then(
			() => {
				setBusy( false );
				setConfirm( null );
				dispatch( toast( sprintf( /* translators: %s: template name */ __( '"%s" deleted.', 'wee-builder' ), template.title ), 'success' ) );
			},
			() => {
				setBusy( false );
				setConfirm( null );
				dispatch( toast( __( 'The template could not be deleted.', 'wee-builder' ), 'error' ) );
			}
		);
	};

	const exportFile = ( template ) => {
		setBusy( true );
		library.store.fetchTree( template ).then(
			( full ) => {
				setBusy( false );
				if ( ! full || ! full.tree ) {
					dispatch( toast( __( 'The template could not be loaded.', 'wee-builder' ), 'error' ) );
					return;
				}
				downloadTemplate( full );
				dispatch( toast( sprintf( /* translators: %s: template name */ __( '"%s" exported.', 'wee-builder' ), template.title ), 'success' ) );
			},
			() => {
				setBusy( false );
				dispatch( toast( __( 'The template could not be loaded.', 'wee-builder' ), 'error' ) );
			}
		);
	};

	const importFile = ( file, done ) => {
		const invalid = () => dispatch( toast( __( 'This is not a Wee-Builder template file.', 'wee-builder' ), 'error' ) );
		if ( file.size > MAX_FILE_SIZE ) {
			dispatch( toast( __( 'The template is too large.', 'wee-builder' ), 'error' ) );
			return;
		}
		setBusy( true );
		readFileText( file ).then(
			( text ) => {
				const parsed = parseTemplateFile( text );
				if ( ! parsed ) {
					setBusy( false );
					invalid();
					return;
				}
				const title = parsed.title || file.name.replace( /\.json$/i, '' );
				library.store.save( { ...parsed, title } ).then(
					( saved ) => {
						setBusy( false );
						// The server drops elements this site does not have.
						const lost = saved.tree ? countNodes( parsed.tree.root ) - countNodes( saved.tree.root ) : 0;
						dispatch(
							toast(
								lost > 0
									? sprintf( /* translators: 1: template name, 2: number of elements */ __( '"%1$s" imported, but %2$d elements are not available on this site.', 'wee-builder' ), saved.title, lost )
									: sprintf( /* translators: %s: template name */ __( '"%s" imported.', 'wee-builder' ), saved.title ),
								lost > 0 ? 'error' : 'success'
							)
						);
						if ( typeof done === 'function' ) {
							done();
						}
					},
					( error ) => {
						setBusy( false );
						dispatch( toast( ( error && error.message ) || __( 'The template could not be imported.', 'wee-builder' ), 'error' ) );
					}
				);
			},
			() => {
				setBusy( false );
				invalid();
			}
		);
	};

	return { busy, confirm, askDelete: setConfirm, cancelDelete: () => setConfirm( null ), insert, remove, exportFile, importFile };
}
