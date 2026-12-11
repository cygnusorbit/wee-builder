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

	return { busy, confirm, askDelete: setConfirm, cancelDelete: () => setConfirm( null ), insert, remove };
}
