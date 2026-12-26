/**
 * Top bar: exit, title, device switcher, undo/redo, navigator toggle,
 * keyboard shortcuts ("?"), preview link and the Save/Update button.
 */
import { __ } from '@wordpress/i18n';
import { useState, useCallback, useRef, useEffect } from '@wordpress/element';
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
 * Main button label and whether it can be pressed. A live page says "Update"
 * (pressable while there are changes); a page that is not live says "Publish"
 * (always pressable: publishing needs no change).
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
	if ( PUBLISHED_STATUSES.includes( status ) ) {
		return s.dirty ? { label: __( 'Update', 'wee-builder' ), disabled: false } : { label: __( 'Saved', 'wee-builder' ), disabled: true };
	}
	return { label: __( 'Publish', 'wee-builder' ), disabled: false };
}

function IconButton( { icon, label, onClick, disabled, pressed, className = '' } ) {
	return (
		<button
			type="button"
			className={ 'wee-icon-button' + ( pressed ? ' is-pressed' : '' ) + ( className ? ' ' + className : '' ) }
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

/**
 * wee-patch-1308: open/close, focus and keys shared by the top bar's split buttons.
 */
function useSplitMenu() {
	const [ open, setOpen ] = useState( false );
	const ref = useRef( null );

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const node = ref.current;
		const doc = node ? node.ownerDocument : document;
		const first = node && node.querySelector( '[role="menuitem"]' );
		if ( first ) {
			first.focus();
		}
		const onDown = ( event ) => {
			if ( node && ! node.contains( event.target ) ) {
				setOpen( false );
			}
		};
		doc.addEventListener( 'mousedown', onDown );
		return () => doc.removeEventListener( 'mousedown', onDown );
	}, [ open ] );

	const onKeyDown = ( event ) => {
		if ( ! open || ! ref.current ) {
			return;
		}
		if ( event.key === 'Escape' || event.key === 'Esc' ) {
			event.preventDefault();
			event.stopPropagation();
			setOpen( false );
			const toggle = ref.current.querySelector( '.wee-split__toggle' );
			if ( toggle ) {
				toggle.focus();
			}
			return;
		}
		if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
			event.preventDefault();
			const items = Array.from( ref.current.querySelectorAll( '[role="menuitem"]' ) );
			const at = items.indexOf( ref.current.ownerDocument.activeElement );
			const step = event.key === 'ArrowDown' ? 1 : -1;
			const next = items[ ( at + step + items.length ) % items.length ];
			if ( next ) {
				next.focus();
			}
		}
	};

	const run = ( fn ) => () => {
		setOpen( false );
		fn();
	};

	return { open, setOpen, ref, onKeyDown, run };
}

/**
 * wee-patch-1308: Exit, with a menu like Save: back to where you came from, or the
 * page's Page Options in WordPress.
 */
export function SplitExit( { exitUrl, optionsUrl, dashboardUrl } ) {
	const { open, setOpen, ref, onKeyDown } = useSplitMenu();
	// wee-patch-1345: with no Page Options to offer, the second choice is the dashboard.
	const other = optionsUrl || dashboardUrl;
	const exit = (
		<a className={ 'wee-exit' + ( other ? ' wee-split__main' : '' ) } href={ exitUrl } aria-label={ __( 'Exit editor', 'wee-builder' ) } title={ __( 'Exit editor', 'wee-builder' ) }>
			{ __( 'Exit', 'wee-builder' ) }
		</a>
	);

	if ( ! other ) {
		return exit;
	}

	return (
		<div className="wee-split wee-split--exit" ref={ ref } onKeyDown={ onKeyDown }>
			{ exit }
			<button
				type="button"
				className="wee-exit wee-split__toggle"
				aria-label={ __( 'More exit options', 'wee-builder' ) }
				aria-haspopup="menu"
				aria-expanded={ open ? 'true' : 'false' }
				onClick={ () => setOpen( ! open ) }
			>
				{ uiIcon( 'chevron' ) }
			</button>
			{ open ? (
				<div className="wee-split__menu" role="menu" aria-label={ __( 'Exit options', 'wee-builder' ) }>
					<a role="menuitem" className="wee-split__item" href={ exitUrl } onClick={ () => setOpen( false ) }>
						{ uiIcon( 'exit' ) }
						<span>{ __( 'Previous Page', 'wee-builder' ) }</span>
					</a>
					<a role="menuitem" className="wee-split__item" href={ other } onClick={ () => setOpen( false ) }>
						{ uiIcon( optionsUrl ? 'sliders' : 'desktop' ) }
						<span>{ optionsUrl ? __( 'Page Options', 'wee-builder' ) : __( 'Dashboard', 'wee-builder' ) }</span>
					</a>
				</div>
			) : null }
		</div>
	);
}

/**
 * The split save button: main action + a chevron menu (Save Draft, Save as
 * Template, View Page). Escape and a click outside close the menu; Up/Down move
 * between the items.
 */
export function SplitSave( { save, saveError, saving, dirty, published, viewUrl, onSave, onSaveTemplate } ) {
	const { open, setOpen, ref, onKeyDown, run } = useSplitMenu();

	return (
		<div className="wee-split" ref={ ref } onKeyDown={ onKeyDown }>
			<button
				type="button"
				className={ 'wee-save wee-split__main' + ( saveError ? ' has-error' : dirty || saving ? ' is-primary is-unsaved' : save.disabled ? ' is-saved' : ' is-primary' ) } // wee-patch-1302, 1303
				disabled={ save.disabled }
				onClick={ () => onSave( published || saveError ? undefined : { status: 'publish' } ) }
			>
				{ save.label }
			</button>
			<button
				type="button"
				className={ 'wee-save wee-split__toggle' + ( saveError ? ' has-error' : dirty || saving ? ' is-primary is-unsaved' : save.disabled ? ' is-saved' : ' is-primary' ) }
				aria-label={ __( 'More save options', 'wee-builder' ) }
				aria-haspopup="menu"
				aria-expanded={ open ? 'true' : 'false' }
				disabled={ saving }
				onClick={ () => setOpen( ! open ) }
			>
				{ uiIcon( 'chevron' ) }
			</button>
			{ open ? (
				<div className="wee-split__menu" role="menu" aria-label={ __( 'Save options', 'wee-builder' ) }>
					<button type="button" role="menuitem" className="wee-split__item" onClick={ run( () => onSave( { status: 'draft' } ) ) }>
						{ uiIcon( 'draft' ) }
						<span>{ published ? __( 'Switch to Draft', 'wee-builder' ) : __( 'Save Draft', 'wee-builder' ) }</span>
					</button>
					{ onSaveTemplate ? (
						<button type="button" role="menuitem" className="wee-split__item" onClick={ run( onSaveTemplate ) }>
							{ uiIcon( 'folder' ) }
							<span>{ __( 'Save as Template', 'wee-builder' ) }</span>
						</button>
					) : null }
					{ viewUrl ? (
						<a
							role="menuitem"
							className="wee-split__item"
							href={ viewUrl }
							target="_blank"
							rel="noopener noreferrer"
							aria-label={ __( 'View Page (opens in a new tab)', 'wee-builder' ) }
							onClick={ () => setOpen( false ) }
						>
							{ uiIcon( 'eye' ) }
							<span>{ __( 'View Page', 'wee-builder' ) }</span>
						</a>
					) : null }
				</div>
			) : null }
		</div>
	);
}

export function TopBar( { onSave, onLibrary, onSearch, onSaveTemplate } ) {
	const config = useConfig();
	const dispatch = useDispatch();
	const device = useSelect( ( s ) => s.device );
	const undoable = useSelect( canUndo );
	const redoable = useSelect( canRedo );
	const navigatorOpen = useSelect( ( s ) => s.navigatorOpen );
	const saving = useSelect( ( s ) => s.saving );
	const saveError = useSelect( ( s ) => s.saveError );
	const dirty = useSelect( ( s ) => s.dirty );
	const postStatus = useSelect( ( s ) => s.postStatus ) || config.status;
	const viewUrl = useSelect( ( s ) => s.viewUrl ) || config.viewUrl;
	const save = saveButtonState( { saving, saveError, dirty }, postStatus );
	const [ helpOpen, setHelpOpen ] = useState( false );
	const closeHelp = useCallback( () => setHelpOpen( false ), [] );

	return (
		<header className="wee-topbar">
			<div className="wee-topbar__start">
				{ config.brand?.logoUrl ? (
					<span className="wee-topbar__logo" title={ config.brand.version ? `v${ config.brand.version }` : undefined }>
						<img src={ config.brand.logoUrl } alt={ config.brand.name } />
					</span>
				) : null }
				{ config.exitUrl ? <SplitExit exitUrl={ config.exitUrl } optionsUrl={ config.optionsUrl } dashboardUrl={ config.dashboardUrl } /> : null }
				<h1 className="wee-topbar__title">{ config.title || __( '(no title)', 'wee-builder' ) }</h1>
			</div>
			<div className="wee-topbar__devices" role="group" aria-label={ __( 'Device preview', 'wee-builder' ) }>
				{ DEVICES.map( ( d ) => (
					<IconButton key={ d } icon={ d } label={ deviceName( d ) } pressed={ device === d } onClick={ () => dispatch( setDevice( d ) ) } />
				) ) }
			</div>
			<div className="wee-topbar__end">
				{ onLibrary && config.templates.canUse ? <IconButton icon="folder" className="wee-topbar__extra" label={ __( 'Library', 'wee-builder' ) } onClick={ onLibrary } /> : null }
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
						{ uiIcon( 'keyboard' ) }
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
				{ onSearch ? <IconButton icon="search" className="wee-topbar__extra" label={ __( 'Search', 'wee-builder' ) } onClick={ onSearch } /> : null }
				<SplitSave
					save={ save }
					saveError={ saveError }
					saving={ saving }
					dirty={ dirty }
					published={ PUBLISHED_STATUSES.includes( postStatus ) }
					viewUrl={ viewUrl }
					onSave={ onSave }
					onSaveTemplate={ onSaveTemplate }
				/>
			</div>
		</header>
	);
}

export default TopBar;
