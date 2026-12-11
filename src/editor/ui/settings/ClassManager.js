/**
 * Class Manager: every CSS class used on this page with its usage count; rename or
 * delete one on all elements at once (a single undo step). Classes are plain
 * `cssClass` tokens, there is no separate global-class store.
 */
import { __, _n, sprintf } from '@wordpress/i18n';
import { useState, useRef, useEffect } from '@wordpress/element';
import { useSelect, useDispatch } from '../../store/context';
import { renameClass, deleteClass } from '../../store/actions';
import { collectClasses, cleanClass } from '../../style/classes';
import { Modal } from '../Modal';
import { uiIcon } from '../../icons/ui-icons';

function Row( { item, onRename, onDelete } ) {
	const [ editing, setEditing ] = useState( false );
	const [ draft, setDraft ] = useState( item.name );
	const nameRef = useRef( null );
	const wasEditing = useRef( false );
	// wee-patch-157: the rename input unmounts; keep the focus in the dialog so Escape still closes only it.
	useEffect( () => {
		if ( ! editing && wasEditing.current && nameRef.current ) {
			nameRef.current.focus();
		}
		wasEditing.current = editing;
	}, [ editing ] );
	const done = ( ok ) => {
		setEditing( false );
		if ( ok && cleanClass( draft ) && cleanClass( draft ) !== item.name ) {
			onRename( item.name, draft );
		}
		setDraft( item.name );
	};
	return (
		<li className="wee-cm__row">
			{ editing ? (
				<input
					className="wee-cm__input"
					type="text"
					aria-label={ sprintf( /* translators: %s: class name */ __( 'Rename %s', 'wee-builder' ), item.name ) }
					value={ draft }
					data-autofocus
					onChange={ ( e ) => setDraft( e.target.value ) }
					onBlur={ () => done( true ) }
					onKeyDown={ ( e ) => {
						if ( e.key === 'Enter' ) {
							e.preventDefault();
							done( true );
						} else if ( e.key === 'Escape' ) {
							e.preventDefault();
							e.stopPropagation();
							done( false );
						}
					} }
				/>
			) : (
				<button type="button" ref={ nameRef } className="wee-cm__name" onClick={ () => setEditing( true ) } title={ __( 'Rename', 'wee-builder' ) }>
					{ item.name }
				</button>
			) }
			<span className="wee-cm__count">{ sprintf( /* translators: %d: number of elements */ _n( '%d element', '%d elements', item.count, 'wee-builder' ), item.count ) }</span>
			<button type="button" className="wee-icon-button wee-cm__delete" aria-label={ sprintf( /* translators: %s: class name */ __( 'Delete %s', 'wee-builder' ), item.name ) } onClick={ () => onDelete( item.name ) }>
				{ uiIcon( 'trash' ) }
			</button>
		</li>
	);
}

export function ClassManager( { onClose } ) {
	const tree = useSelect( ( s ) => s.tree );
	const dispatch = useDispatch();
	const [ q, setQ ] = useState( '' );
	const searchRef = useRef( null );
	const refocus = () => setTimeout( () => searchRef.current && searchRef.current.focus(), 0 );
	const all = collectClasses( tree );
	const list = all.filter( ( c ) => c.name.toLowerCase().includes( q.trim().toLowerCase() ) );
	return (
		<Modal title={ __( 'Class Manager', 'wee-builder' ) } onClose={ onClose } className="wee-cm">
			<input
				className="wee-cm__search"
				type="search"
				placeholder={ __( 'Search', 'wee-builder' ) }
				aria-label={ __( 'Search classes', 'wee-builder' ) }
				value={ q }
				ref={ searchRef }
				data-autofocus
				onChange={ ( e ) => setQ( e.target.value ) }
			/>
			{ list.length ? (
				<ul className="wee-cm__list">
					{ list.map( ( item ) => (
						<Row key={ item.name } item={ item } onRename={ ( a, b ) => { dispatch( renameClass( a, b ) ); refocus(); } } onDelete={ ( n ) => { dispatch( deleteClass( n ) ); refocus(); } } />
					) ) }
				</ul>
			) : (
				<p className="wee-cm__empty">{ all.length ? __( 'No class matches your search.', 'wee-builder' ) : __( 'No classes are used on this page yet.', 'wee-builder' ) }</p>
			) }
			<p className="wee-cm__note">{ __( 'Renaming or deleting a class changes every element that uses it.', 'wee-builder' ) }</p>
		</Modal>
	);
}

export default ClassManager;
