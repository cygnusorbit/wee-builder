/**
 * Link dialog for rich text on the canvas (P5; replaces window.prompt):
 * the plugin's own Modal with an address field checked by richtextHref()
 * (the same rules as the server's rich text filter), an "Open in new tab"
 * slide toggle and, for an existing link, "Remove link".
 *
 * onAnswer( result ) is called once: { href, newTab } (Apply),
 * { remove: true } (Remove link) or null (Cancel, Escape, backdrop).
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { Modal } from './Modal';
import { SlideToggle } from './SlideToggle';
import { richtextHref } from '../support/safeHref';

export const LINK_PLACEHOLDER = 'https://';

/**
 * @param {string} value Typed address.
 * @return {Object} { href, error }: href '' when it cannot be used.
 */
export function checkLink( value ) {
	const raw = String( value || '' ).trim();
	if ( raw === '' || raw === LINK_PLACEHOLDER ) {
		return { href: '', error: '' };
	}
	const href = richtextHref( raw );
	return href
		? { href, error: '' }
		: {
			href: '',
			error: __( 'This address cannot be used. Use a web address (https://…), a path on this site (/about), mailto: or tel:.', 'wee-builder' ),
		};
}

export function LinkDialog( { request, onAnswer } ) {
	const r = request || {};
	const [ url, setUrl ] = useState( r.href || LINK_PLACEHOLDER );
	const [ newTab, setNewTab ] = useState( r.newTab === true );
	const { href, error } = checkLink( url );
	const cancel = () => onAnswer( null );

	const submit = ( event ) => {
		event.preventDefault();
		if ( href ) {
			onAnswer( { href, newTab } );
		}
	};

	return (
		<Modal title={ r.hasLink ? __( 'Edit link', 'wee-builder' ) : __( 'Add link', 'wee-builder' ) } onClose={ cancel } className="wee-modal--link">
			<form onSubmit={ submit } noValidate>
				<label className="wee-field__label" htmlFor="wee-link-url">
					{ __( 'Link address', 'wee-builder' ) }
				</label>
				<input
					id="wee-link-url"
					className="wee-input"
					type="text"
					inputMode="url"
					autoComplete="off"
					spellCheck={ false }
					value={ url }
					onChange={ ( e ) => setUrl( e.target.value ) }
					aria-invalid={ error ? 'true' : 'false' }
					aria-describedby={ error ? 'wee-link-url-error' : undefined }
					data-autofocus
				/>
				{ error ? (
					<p id="wee-link-url-error" className="wee-modal__error" role="alert">
						{ error }
					</p>
				) : null }
				<SlideToggle label={ __( 'Open in new tab', 'wee-builder' ) } checked={ newTab } onChange={ setNewTab } className="wee-modal__toggle" />
				<div className="wee-modal__actions">
					{ r.hasLink ? (
						<button type="button" className="wee-button wee-button--danger wee-modal__remove" onClick={ () => onAnswer( { remove: true } ) }>
							{ __( 'Remove link', 'wee-builder' ) }
						</button>
					) : null }
					<button type="button" className="wee-button" onClick={ cancel }>
						{ __( 'Cancel', 'wee-builder' ) }
					</button>
					<button type="submit" className="wee-button wee-button--primary" disabled={ ! href }>
						{ __( 'Apply', 'wee-builder' ) }
					</button>
				</div>
			</form>
		</Modal>
	);
}

export default LinkDialog;
