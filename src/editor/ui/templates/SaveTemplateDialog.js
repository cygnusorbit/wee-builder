/**
 * "Save as template" dialog (opened from the context menu): a name field,
 * Save and Cancel. Saves the node's section (the container itself or its
 * nearest container ancestor, templates/model.js sectionFor) through the
 * template library store, then reports with a toast.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useSelect, useDispatch, useConfig } from '../../store/context';
import { toast } from '../../store/actions';
import { sectionFor, templateTree, stripIds } from '../../templates/model';
import { useTemplates } from '../../templates/context';
import { Modal } from '../Modal';

export const MAX_TITLE = 120;

export function SaveTemplateDialog( { nodeId, page = false, onClose } ) {
	const tree = useSelect( ( s ) => s.tree );
	const dispatch = useDispatch();
	const config = useConfig();
	const library = useTemplates();
	const section = page ? ( tree && Array.isArray( tree.root ) && tree.root.length ? tree : null ) : sectionFor( tree, nodeId );
	const label = config.elementMap.container ? config.elementMap.container.label : __( 'Container', 'wee-builder' );
	const [ title, setTitle ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const name = title.trim();

	const submit = ( event ) => {
		event.preventDefault();
		if ( ! name || ! section || ! library || busy ) {
			return;
		}
		setBusy( true );
		setError( '' );
		library.store.save( page ? { title: name, kind: 'page', tree: { version: 1, root: stripIds( section.root ) } } : { title: name, kind: 'section', tree: templateTree( section ) } ).then(
			( saved ) => {
				dispatch( toast( sprintf( /* translators: %s: template name */ __( 'Template "%s" saved.', 'wee-builder' ), saved.title || name ), 'success' ) );
				onClose();
			},
			( e ) => {
				setBusy( false );
				setError( ( e && e.message ) || __( 'The template could not be saved.', 'wee-builder' ) );
			}
		);
	};

	return (
		<Modal title={ page ? __( 'Save page as template', 'wee-builder' ) : __( 'Save as template', 'wee-builder' ) } onClose={ onClose } className="wee-modal--save-template">
			<form onSubmit={ submit }>
				{ page && section ? (
					<p className="wee-modal__message">{ __( 'Saves this whole page to your template library.', 'wee-builder' ) }</p>
				) : section ? (
					<p className="wee-modal__message">
						{ sprintf(
							/* translators: %s: element name (Container) */
							__( 'Saves this %s and everything in it to your template library.', 'wee-builder' ),
							label
						) }
					</p>
				) : (
					<p className="wee-modal__message" role="alert">
						{ page ? __( 'This page is empty, so there is nothing to save.', 'wee-builder' ) : __( 'This element is not inside a container, so there is nothing to save.', 'wee-builder' ) }
					</p>
				) }
				<label className="wee-field__label" htmlFor="wee-template-name">
					{ __( 'Template name', 'wee-builder' ) }
				</label>
				<input
					id="wee-template-name"
					className="wee-input"
					type="text"
					maxLength={ MAX_TITLE }
					value={ title }
					onChange={ ( e ) => setTitle( e.target.value ) }
					disabled={ ! section || busy }
					data-autofocus
				/>
				{ error ? (
					<p className="wee-modal__error" role="alert">
						{ error }
					</p>
				) : null }
				<div className="wee-modal__actions">
					<button type="button" className="wee-button" onClick={ onClose }>
						{ __( 'Cancel', 'wee-builder' ) }
					</button>
					<button type="submit" className="wee-button wee-button--primary" disabled={ ! name || ! section || ! library || busy }>
						{ busy ? __( 'Saving…', 'wee-builder' ) : __( 'Save template', 'wee-builder' ) }
					</button>
				</div>
			</form>
		</Modal>
	);
}

export default SaveTemplateDialog;
