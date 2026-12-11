/**
 * Top bar: exit, title, device switcher, undo/redo, navigator toggle,
 * keyboard shortcuts ("?"), preview link and the Save/Update button.
 */
import { __ } from '@wordpress/i18n';
import { useState, useCallback } from '@wordpress/element';
import { ShortcutsPopover } from './ShortcutsPopover';
import { useSelect, useDispatch, useConfig } from '../store/context';
import { setDevice, undo, redo, toggleNavigator } from '../store/actions';
import { canUndo, canRedo } from '../store/selectors';
import { DEVICES } from '../model/tree';
import { uiIcon } from '../icons/ui-icons';

export function deviceName( device ) {
	return {
		desktop: __( 'Desktop', 'wee-builder' ),
		tablet: __( 'Tablet', 'wee-builder' ),
		mobile: __( 'Mobile', 'wee-builder' ),
	}[ device ];
}

/**
 * Statuses of live posts: the button says "Update" (they never autosave).
 */
export const PUBLISHED_STATUSES = Object.freeze( [ 'publish', 'future', 'private' ] );

/**
 * Save button label and whether it can be pressed.
 *
 * @param {Object} s      State.
 * @param {string} status Post status.
 * @return {{label: string, disabled: boolean}} Button state.
 */
export function saveButtonState( s, status ) {
	if ( s.saving ) {
		return { label: __( 'Saving…', 'wee-builder' ), disabled: true };
	}
	if ( s.saveError ) {
		return { label: __( 'Retry save', 'wee-builder' ), disabled: false };
	}
	if ( ! s.dirty ) {
		return { label: __( 'Saved', 'wee-builder' ), disabled: true };
	}
	return {
		label: PUBLISHED_STATUSES.includes( status ) ? __( 'Update', 'wee-builder' ) : __( 'Save', 'wee-builder' ),
		disabled: false,
	};
}

function IconButton( { icon, label, onClick, disabled, pressed } ) {
	return (
		<button
			type="button"
			className={ 'wee-icon-button' + ( pressed ? ' is-pressed' : '' ) }
			aria-label={ label }
			title={ label }
			aria-pressed={ pressed === undefined ? undefined : pressed ? 'true' : 'false' }
			disabled={ disabled }
			onClick={ onClick }
		>
			{ uiIcon( icon ) }
		</button>
	);
}

export function TopBar( { onSave, onLibrary } ) {
	const config = useConfig();
	const dispatch = useDispatch();
	const device = useSelect( ( s ) => s.device );
	const undoable = useSelect( canUndo );
	const redoable = useSelect( canRedo );
	const navigatorOpen = useSelect( ( s ) => s.navigatorOpen );
	const saving = useSelect( ( s ) => s.saving );
	const saveError = useSelect( ( s ) => s.saveError );
	const dirty = useSelect( ( s ) => s.dirty );
	const save = saveButtonState( { saving, saveError, dirty }, config.status );
	const [ helpOpen, setHelpOpen ] = useState( false );
	const closeHelp = useCallback( () => setHelpOpen( false ), [] );

	return (
		<header className="wee-topbar">
			<div className="wee-topbar__start">
				{ config.exitUrl ? (
					<a className="wee-icon-button" href={ config.exitUrl } aria-label={ __( 'Exit editor', 'wee-builder' ) } title={ __( 'Exit editor', 'wee-builder' ) }>
						{ uiIcon( 'exit' ) }
					</a>
				) : null }
				<h1 className="wee-topbar__title">{ config.title || __( '(no title)', 'wee-builder' ) }</h1>
			</div>
			<div className="wee-topbar__devices" role="group" aria-label={ __( 'Device preview', 'wee-builder' ) }>
				{ DEVICES.map( ( d ) => (
					<IconButton key={ d } icon={ d } label={ deviceName( d ) } pressed={ device === d } onClick={ () => dispatch( setDevice( d ) ) } />
				) ) }
			</div>
			<div className="wee-topbar__end">
				{ onLibrary && config.templates.canUse ? <IconButton icon="folder" label={ __( 'Library', 'wee-builder' ) } onClick={ onLibrary } /> : null }
				<IconButton icon="undo" label={ __( 'Undo', 'wee-builder' ) } disabled={ ! undoable } onClick={ () => dispatch( undo() ) } />
				<IconButton icon="redo" label={ __( 'Redo', 'wee-builder' ) } disabled={ ! redoable } onClick={ () => dispatch( redo() ) } />
				<IconButton
					icon="layers"
					label={ __( 'Navigator', 'wee-builder' ) }
					pressed={ navigatorOpen }
					onClick={ () => dispatch( toggleNavigator() ) }
				/>
				<span className="wee-shortcuts-toggle">
					<button
						type="button"
						className={ 'wee-icon-button wee-icon-button--text' + ( helpOpen ? ' is-pressed' : '' ) }
						aria-label={ __( 'Keyboard shortcuts', 'wee-builder' ) }
						title={ __( 'Keyboard shortcuts', 'wee-builder' ) }
						aria-expanded={ helpOpen ? 'true' : 'false' }
						onClick={ () => setHelpOpen( ! helpOpen ) }
					>
						?
					</button>
					{ helpOpen ? <ShortcutsPopover onClose={ closeHelp } /> : null }
				</span>
				{ config.viewUrl ? (
					<a
						className="wee-icon-button"
						href={ config.viewUrl }
						target="_blank"
						rel="noopener noreferrer"
						aria-label={ __( 'Preview (opens in a new tab)', 'wee-builder' ) }
						title={ __( 'Preview', 'wee-builder' ) }
					>
						{ uiIcon( 'eye' ) }
					</a>
				) : null }
				{ dirty && ! saving ? (
					<span className="wee-topbar__unsaved">
						<span className="wee-topbar__unsaved-dot" aria-hidden="true" />
						{ __( 'Unsaved changes', 'wee-builder' ) }
					</span>
				) : null }
				<button
					type="button"
					className={ 'wee-save' + ( save.disabled ? '' : ' is-primary' ) + ( saveError ? ' has-error' : '' ) }
					disabled={ save.disabled }
					onClick={ onSave }
				>
					{ save.label }
				</button>
			</div>
		</header>
	);
}

export default TopBar;
