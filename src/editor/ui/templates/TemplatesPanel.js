/**
 * Elements > Templates: the template library.
 *
 * - "Saved": the site's templates (newest first), each with its name, a
 *   small preview (icons of the element types inside), Insert and Delete
 *   (only when the user may delete it; asks first in a ConfirmDialog);
 * - "Starter": the bundled sections (read-only, never stored).
 *
 * Insert puts the template's containers after the selected node's
 * top-level container, or at the end of the page (the layout-preset rule),
 * with fresh ids, in one undo step.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { useDispatch, useStore, useConfig } from '../../store/context';
import { insertMany, toast } from '../../store/actions';
import { useTemplates } from '../../templates/context';
import { templateNodes, insertIndex } from '../../templates/model';
import { elementIcon } from '../../icons/element-icons';
import { uiIcon } from '../../icons/ui-icons';
import { ConfirmDialog } from '../Modal';

function Preview( { types, elementMap } ) {
	const list = Array.isArray( types ) ? types : [];
	return (
		<span className="wee-template__preview" aria-hidden="true">
			{ list.map( ( type ) => (
				<span key={ type } className="wee-template__type" title={ elementMap[ type ] ? elementMap[ type ].label : type }>
					{ elementIcon( type ) }
				</span>
			) ) }
		</span>
	);
}

function Item( { template, elementMap, onInsert, onDelete, busy } ) {
	return (
		<li className="wee-template" data-template={ String( template.id ) }>
			<div className="wee-template__head">
				<span className="wee-template__title">{ template.title }</span>
				<Preview types={ template.preview } elementMap={ elementMap } />
			</div>
			<div className="wee-template__actions">
				<button
					type="button"
					className="wee-button wee-button--primary"
					disabled={ busy }
					aria-label={ sprintf( /* translators: %s: template name */ __( 'Insert %s', 'wee-builder' ), template.title ) }
					onClick={ () => onInsert( template ) }
				>
					{ __( 'Insert', 'wee-builder' ) }
				</button>
				{ onDelete && template.canDelete ? (
					<button
						type="button"
						className="wee-icon-button wee-template__delete"
						aria-label={ sprintf( /* translators: %s: template name */ __( 'Delete %s', 'wee-builder' ), template.title ) }
						title={ __( 'Delete', 'wee-builder' ) }
						onClick={ () => onDelete( template ) }
					>
						{ uiIcon( 'trash' ) }
					</button>
				) : null }
			</div>
		</li>
	);
}

export function TemplatesPanel() {
	const library = useTemplates();
	const dispatch = useDispatch();
	const store = useStore();
	const config = useConfig();
	const [ busy, setBusy ] = useState( false );
	const [ confirm, setConfirm ] = useState( null );

	useEffect( () => {
		if ( library ) {
			library.store.load();
		}
	}, [ library && library.store ] ); // eslint-disable-line react-hooks/exhaustive-deps

	if ( ! library ) {
		return <p className="wee-panel__empty">{ __( 'Templates are not available.', 'wee-builder' ) }</p>;
	}

	const { state } = library;

	const insert = ( template ) => {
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

	return (
		<div className="wee-templates">
			{ state.status === 'loading' || state.status === 'idle' ? (
				<p className="wee-panel__empty" role="status">
					{ __( 'Loading templates…', 'wee-builder' ) }
				</p>
			) : null }
			{ state.status === 'error' ? (
				<div className="wee-panel__empty" role="alert">
					<p>{ __( 'The templates could not be loaded.', 'wee-builder' ) }</p>
					<button type="button" className="wee-button" onClick={ () => library.store.load( true ) }>
						{ __( 'Try again', 'wee-builder' ) }
					</button>
				</div>
			) : null }
			{ state.status === 'ready' ? (
				<>
					<section className="wee-elements__section">
						<h2 className="wee-panel__heading">{ __( 'Saved', 'wee-builder' ) }</h2>
						{ state.templates.length ? (
							<ul className="wee-templates__list" aria-label={ __( 'Saved templates', 'wee-builder' ) }>
								{ state.templates.map( ( t ) => (
									<Item key={ t.id } template={ t } elementMap={ config.elementMap } onInsert={ insert } onDelete={ setConfirm } busy={ busy } />
								) ) }
							</ul>
						) : (
							<p className="wee-templates__hint">
								{ __( 'No saved templates yet. Right-click a container and choose "Save as template".', 'wee-builder' ) }
							</p>
						) }
					</section>
					<section className="wee-elements__section">
						<h2 className="wee-panel__heading">{ __( 'Starter', 'wee-builder' ) }</h2>
						<ul className="wee-templates__list" aria-label={ __( 'Starter templates', 'wee-builder' ) }>
							{ state.starters.map( ( t ) => (
								<Item key={ t.id } template={ t } elementMap={ config.elementMap } onInsert={ insert } busy={ busy } />
							) ) }
						</ul>
					</section>
				</>
			) : null }
			{ confirm ? (
				<ConfirmDialog
					title={ __( 'Delete template?', 'wee-builder' ) }
					message={ sprintf(
						/* translators: %s: template name */
						__( '"%s" will be removed from the library for everyone. Pages that already use it keep their copy.', 'wee-builder' ),
						confirm.title
					) }
					confirmLabel={ __( 'Delete', 'wee-builder' ) }
					busy={ busy }
					onConfirm={ remove }
					onCancel={ () => setConfirm( null ) }
				/>
			) : null }
		</div>
	);
}

export default TemplatesPanel;
