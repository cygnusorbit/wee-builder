/**
 * A small modal dialog (own markup, no window.prompt/confirm):
 * role="dialog" aria-modal="true" labelled by its title. The first
 * `[data-autofocus]` (else the first control) gets the focus; Tab and
 * Shift+Tab stay inside; Escape or a click on the backdrop closes it; the
 * focus goes back to where it was. Keys typed in the dialog never reach
 * the editor's shortcuts (Delete in a field must not delete the selection).
 *
 * ConfirmDialog is a Modal with a message and Cancel / confirm buttons.
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef } from '@wordpress/element';

let counter = 0;

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export function Modal( { title, onClose, children, className, bar } ) {
	const ref = useRef( null );
	const idRef = useRef( null );
	if ( idRef.current === null ) {
		counter += 1;
		idRef.current = 'wee-modal-title-' + counter;
	}

	useEffect( () => {
		const node = ref.current;
		const doc = node ? node.ownerDocument : null;
		const before = doc ? doc.activeElement : null;
		const first = node && ( node.querySelector( '[data-autofocus]' ) || node.querySelector( FOCUSABLE ) );
		if ( first ) {
			first.focus();
		}
		return () => {
			if ( before && typeof before.focus === 'function' && doc && doc.contains( before ) ) {
				before.focus();
			}
		};
	}, [] );

	const onKeyDown = ( event ) => {
		event.stopPropagation();
		if ( event.key === 'Escape' || event.key === 'Esc' ) {
			event.preventDefault();
			onClose();
			return;
		}
		if ( event.key !== 'Tab' || ! ref.current ) {
			return;
		}
		const items = Array.from( ref.current.querySelectorAll( FOCUSABLE ) );
		if ( ! items.length ) {
			event.preventDefault();
			return;
		}
		const active = ref.current.ownerDocument.activeElement;
		const last = items[ items.length - 1 ];
		if ( event.shiftKey && active === items[ 0 ] ) {
			event.preventDefault();
			last.focus();
		} else if ( ! event.shiftKey && active === last ) {
			event.preventDefault();
			items[ 0 ].focus();
		}
	};

	return (
		<div
			className="wee-modal__backdrop"
			onMouseDown={ ( event ) => event.target === event.currentTarget && onClose() }
		>
			<div
				ref={ ref }
				className={ 'wee-modal' + ( className ? ' ' + className : '' ) }
				role="dialog"
				aria-modal="true"
				aria-labelledby={ idRef.current }
				onKeyDown={ onKeyDown }
			>
				{ bar ? (
					<div className="wee-modal__head">
						<h2 id={ idRef.current } className="wee-modal__title">
							{ title }
						</h2>
						{ bar }
					</div>
				) : (
					<h2 id={ idRef.current } className="wee-modal__title">
						{ title }
					</h2>
				) }
				{ children }
			</div>
		</div>
	);
}

export function ConfirmDialog( { title, message, confirmLabel, onConfirm, onCancel, busy } ) {
	return (
		<Modal title={ title } onClose={ onCancel } className="wee-modal--confirm">
			<p className="wee-modal__message">{ message }</p>
			<div className="wee-modal__actions">
				<button type="button" className="wee-button" onClick={ onCancel } data-autofocus>
					{ __( 'Cancel', 'wee-builder' ) }
				</button>
				<button type="button" className="wee-button wee-button--danger" onClick={ onConfirm } disabled={ !! busy }>
					{ confirmLabel }
				</button>
			</div>
		</Modal>
	);
}

export default Modal;
