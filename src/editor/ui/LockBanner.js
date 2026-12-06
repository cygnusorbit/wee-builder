/**
 * "Being edited by X" banner (Admin\PostLock): shown while another user
 * holds the WordPress post lock, with a Take over link. The app refreshes
 * the lock every config.lock.interval seconds (EditorApp), which also
 * updates the banner.
 */
import { __, sprintf } from '@wordpress/i18n';

export function LockBanner( { lock } ) {
	if ( ! lock || ! lock.locked ) {
		return null;
	}
	return (
		<div className="wee-lock-banner" role="alert">
			<span>
				{ lock.name
					? sprintf( /* translators: %s: user name */ __( 'Being edited by %s. Saving is paused until you take over.', 'wee-builder' ), lock.name )
					: __( 'Someone else is editing this page. Saving is paused until you take over.', 'wee-builder' ) }
			</span>
			{ lock.takeOverUrl ? (
				<a className="wee-button" href={ lock.takeOverUrl }>
					{ __( 'Take over', 'wee-builder' ) }
				</a>
			) : null }
		</div>
	);
}

export default LockBanner;
