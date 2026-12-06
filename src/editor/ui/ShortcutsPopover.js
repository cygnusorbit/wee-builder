/**
 * "Keyboard shortcuts" popover, opened from the "?" button in the top bar.
 * Closes on Escape, on a click outside and with its close button.
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef } from '@wordpress/element';
import { shortcutList } from '../store/shortcuts';
import { uiIcon } from '../icons/ui-icons';

export function ShortcutsPopover( { onClose } ) {
	const ref = useRef( null );

	useEffect( () => {
		const box = ref.current;
		const doc = box ? box.ownerDocument : document;
		const close = box && box.querySelector( 'button' );
		if ( close ) {
			close.focus();
		}
		const onDown = ( e ) => {
			if ( box && ! box.contains( e.target ) && ! ( e.target.closest && e.target.closest( '.wee-shortcuts-toggle' ) ) ) {
				onClose();
			}
		};
		doc.addEventListener( 'mousedown', onDown );
		return () => doc.removeEventListener( 'mousedown', onDown );
	}, [ onClose ] );

	return (
		<div
			ref={ ref }
			className="wee-shortcuts"
			role="dialog"
			aria-label={ __( 'Keyboard shortcuts', 'wee-builder' ) }
			onKeyDown={ ( e ) => {
				if ( e.key === 'Escape' ) {
					e.stopPropagation();
					onClose();
				}
			} }
		>
			<div className="wee-shortcuts__head">
				<h2 className="wee-panel__heading">{ __( 'Keyboard shortcuts', 'wee-builder' ) }</h2>
				<button type="button" className="wee-icon-button" aria-label={ __( 'Close', 'wee-builder' ) } onClick={ onClose }>
					{ uiIcon( 'close' ) }
				</button>
			</div>
			<dl className="wee-shortcuts__list">
				{ shortcutList( __ ).map( ( [ keys, what ] ) => (
					<div key={ keys } className="wee-shortcuts__row">
						<dt>
							<kbd>{ keys }</kbd>
						</dt>
						<dd>{ what }</dd>
					</div>
				) ) }
			</dl>
		</div>
	);
}

export default ShortcutsPopover;
