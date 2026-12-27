/**
 * Repeater field: a list of items, each edited with the field's
 * `item_schema` (any non-repeater field type), inside the panel.
 *
 * Every item is a collapsible block whose header shows its title (the
 * `title_key` field; a select shows its option label) with buttons: move
 * up, move down, duplicate, delete. "Add item" appends an item with the
 * item defaults. `min`/`max` (default 20) disable delete/add at the limits.
 * Moves are buttons (no drag), so they work with keyboard and touch in every
 * browser. Values are cleaned like the server does (model/sanitizeField.js).
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState, useId } from '@wordpress/element';
import { itemSchema, repeaterLimits, defaultItem, sanitizeRepeater } from '../../model/sanitizeField';
import { uiIcon } from '../../icons/ui-icons';
import { FieldGroups } from './FieldGroups'; // wee-patch-1435
import { mediaLibrary } from './ImageField';

/**
 * Items for a bulk pick: one default item per attachment, with the picture in `imageKey` and
 * title / caption / alt filled from the media item when the item schema has those fields.
 *
 * @param {Object} field    Repeater field.
 * @param {string} imageKey Key of the image field.
 * @param {Array}  picked   Attachment JSON objects.
 * @param {number} room     How many more items fit.
 * @return {Array} New items.
 */
export function bulkItems( field, imageKey, picked, room ) {
	const keys = itemSchema( field ).map( ( f ) => f.key );
	return picked.slice( 0, Math.max( 0, room ) ).map( ( a ) => {
		const item = defaultItem( field );
		item[ imageKey ] = { id: Number( a.id ) || 0, url: String( a.url || '' ), alt: String( a.alt || '' ) };
		if ( keys.includes( 'title' ) ) {
			item.title = String( a.title || '' );
		}
		if ( keys.includes( 'caption' ) ) {
			item.caption = String( a.caption || '' );
		}
		return item;
	} );
}

/**
 * Header text of an item.
 *
 * @param {Object} field Repeater field.
 * @param {Object} item  Item.
 * @param {number} index Index.
 * @return {string} Title.
 */
export function itemTitle( field, item, index ) {
	const key = field.title_key;
	const sub = itemSchema( field ).find( ( f ) => f.key === key );
	let text = sub && item && item[ key ] !== undefined && item[ key ] !== null ? String( item[ key ] ) : '';
	if ( sub && sub.type === 'select' && Array.isArray( sub.options ) ) {
		const option = sub.options.find( ( o ) => o.value === text );
		text = option ? option.label : text;
	}
	/* translators: %d: item number */
	return text.trim() || sprintf( __( 'Item %d', 'wee-builder' ), index + 1 );
}

/**
 * List helpers (pure).
 */
export const listOps = {
	move: ( list, from, to ) => {
		if ( to < 0 || to >= list.length || from === to ) {
			return list;
		}
		const next = list.slice();
		const [ item ] = next.splice( from, 1 );
		next.splice( to, 0, item );
		return next;
	},
	duplicate: ( list, index ) => {
		const x = list[ index ];
		const copy = x && typeof x === 'object' ? JSON.parse( JSON.stringify( x ) ) : x;
		return [ ...list.slice( 0, index + 1 ), copy, ...list.slice( index + 1 ) ];
	},
	remove: ( list, index ) => list.filter( ( x, i ) => i !== index ),
};

// The Field dispatcher is passed in (avoids a circular import with ./index).
function Item( { field, item, index, count, limits, open, onToggle, onChange, onMove, onDuplicate, onRemove, FieldComponent } ) {
	const bodyId = useId();
	const title = itemTitle( field, item, index );
	const btn = ( icon, label, onClick, disabled, extra ) => (
		<button type="button" className={ 'wee-icon-button wee-repeater__btn' + ( extra ? ' ' + extra : '' ) } aria-label={ label } title={ label } onClick={ onClick } disabled={ disabled }>
			{ uiIcon( icon ) }
		</button>
	);
	return (
		<li className={ 'wee-repeater__item' + ( open ? ' is-open' : '' ) }>
			<div className="wee-repeater__head">
				<span className="wee-repeater__move">
					{ btn( 'up', sprintf( /* translators: %s: item title */ __( 'Move %s up', 'wee-builder' ), title ), () => onMove( index - 1 ), index === 0, 'wee-repeater__btn--move' ) }
					{ btn( 'down', sprintf( /* translators: %s: item title */ __( 'Move %s down', 'wee-builder' ), title ), () => onMove( index + 1 ), index === count - 1, 'wee-repeater__btn--move' ) }
				</span>
				<button type="button" className="wee-repeater__toggle" aria-expanded={ open ? 'true' : 'false' } aria-controls={ bodyId } onClick={ onToggle }>
					<span className="wee-repeater__chevron" aria-hidden="true">{ uiIcon( 'chevron' ) }</span>
					<span className="wee-repeater__title">{ title }</span>
				</button>
				<span className="wee-repeater__actions">
					{ btn( 'copy', sprintf( /* translators: %s: item title */ __( 'Duplicate %s', 'wee-builder' ), title ), onDuplicate, count >= limits.max ) }
					{ btn( 'trash', sprintf( /* translators: %s: item title */ __( 'Delete %s', 'wee-builder' ), title ), onRemove, count <= limits.min ) }
				</span>
			</div>
			{ open ? (
				<div id={ bodyId } className="wee-repeater__body">
					<FieldGroups
						fields={ itemSchema( field ) }
						modified={ ( sub ) => Object.prototype.hasOwnProperty.call( item, sub.key ) && JSON.stringify( item[ sub.key ] ) !== JSON.stringify( sub.default ) }
						render={ ( sub ) => (
							<FieldComponent
								key={ sub.key }
								field={ sub }
								value={ Object.prototype.hasOwnProperty.call( item, sub.key ) ? item[ sub.key ] : sub.default }
								onChange={ ( v ) => onChange( { ...item, [ sub.key ]: v } ) }
							/>
						) }
					/>
				</div>
			) : null }
		</li>
	);
}

export function createRepeaterField( FieldComponent ) {
	return function RepeaterField( { field, value, onChange } ) {
		const items = Array.isArray( value ) ? value : sanitizeRepeater( field, value, field.default );
		const limits = repeaterLimits( field );
		// Open state per position; moved along with the items.
		const [ open, setOpen ] = useState( () => items.map( () => false ) );
		const [ confirmClear, setConfirmClear ] = useState( false );
		const isOpen = ( i ) => !! open[ i ];
		const commit = ( next, nextOpen ) => {
			setOpen( nextOpen );
			onChange( next );
		};
		const flags = items.map( ( x, i ) => isOpen( i ) );
		const media = field.bulk_image ? mediaLibrary() : null;
		const pickMany = () => {
			const frame = media( { title: __( 'Bulk Upload', 'wee-builder' ), multiple: 'add', library: { type: 'image' }, button: { text: __( 'Add to gallery', 'wee-builder' ) } } );
			frame.on( 'select', () => {
				const picked = frame.state().get( 'selection' ).toJSON();
				const added = bulkItems( field, field.bulk_image, picked, limits.max - items.length );
				if ( added.length ) {
					commit( [ ...items, ...added ], [ ...flags, ...added.map( () => false ) ] );
				}
			} );
			frame.open();
		};
		return (
			<fieldset className="wee-field wee-repeater">
				<legend className="wee-field__label">{ field.label }</legend>
				{ items.length ? (
					<ol className="wee-repeater__list">
						{ items.map( ( item, i ) => (
							<Item
								// eslint-disable-next-line react/no-array-index-key -- items have no ids; open state moves with them.
								key={ i }
								field={ field }
								item={ item && typeof item === 'object' ? item : {} }
								index={ i }
								count={ items.length }
								limits={ limits }
								open={ isOpen( i ) }
								FieldComponent={ FieldComponent }
								onToggle={ () => setOpen( flags.map( ( f, j ) => ( j === i ? ! f : f ) ) ) }
								onChange={ ( next ) => onChange( items.map( ( x, j ) => ( j === i ? next : x ) ) ) }
								onMove={ ( to ) => commit( listOps.move( items, i, to ), listOps.move( flags, i, to ) ) }
								onDuplicate={ () => commit( listOps.duplicate( items, i ), listOps.duplicate( flags, i ) ) }
								onRemove={ () => commit( listOps.remove( items, i ), listOps.remove( flags, i ) ) }
							/>
						) ) }
					</ol>
				) : (
					<p className="wee-panel__empty">{ __( 'No items yet.', 'wee-builder' ) }</p>
				) }
				<div className="wee-repeater__bar">
				<button
					type="button"
					className="wee-button wee-repeater__add"
					disabled={ items.length >= limits.max }
					onClick={ () => commit( [ ...items, defaultItem( field ) ], [ ...flags, true ] ) }
				>
					{ uiIcon( 'plus' ) }
					<span>{ __( 'Add Item', 'wee-builder' ) }</span>
				</button>
				{ media ? (
					<button type="button" className="wee-button wee-repeater__add wee-repeater__bulk" disabled={ items.length >= limits.max } onClick={ pickMany }>
						{ uiIcon( 'plus' ) }
						<span>{ __( 'Bulk Upload', 'wee-builder' ) }</span>
					</button>
				) : null }
				{ field.bulk_image ? (
					<button type="button" className="wee-button wee-repeater__add wee-repeater__clear" disabled={ items.length <= limits.min } onClick={ () => setConfirmClear( true ) }>
						{ uiIcon( 'trash' ) }
						<span>{ __( 'Clear All', 'wee-builder' ) }</span>
					</button>
				) : null }
				</div>
				{ confirmClear ? (
					// eslint-disable-next-line jsx-a11y/no-static-element-interactions -- backdrop click and Esc cancel; the dialog itself is keyboard reachable.
					<div
						className="wee-repeater__confirm-backdrop"
						onClick={ () => setConfirmClear( false ) }
						onKeyDown={ ( e ) => {
							if ( e.key === 'Escape' ) {
								e.stopPropagation();
								setConfirmClear( false );
							}
						} }
					>
						{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */ }
						<div className="wee-repeater__confirm" role="alertdialog" aria-modal="true" aria-labelledby="wee-clear-title" aria-describedby="wee-clear-desc" onClick={ ( e ) => e.stopPropagation() }>
							<h3 id="wee-clear-title" className="wee-repeater__confirm-title">{ __( 'Delete all pictures?', 'wee-builder' ) }</h3>
							<p id="wee-clear-desc" className="wee-repeater__confirm-text">
								{ sprintf( /* translators: %d: number of pictures */ __( 'This removes all %d pictures from this gallery. You can undo it with the Undo button until you leave the editor.', 'wee-builder' ), items.length - limits.min ) }
							</p>
							<div className="wee-repeater__confirm-actions">
								{ /* eslint-disable-next-line jsx-a11y/no-autofocus -- the safe choice gets focus in a destructive prompt. */ }
								<button type="button" className="wee-button" autoFocus onClick={ () => setConfirmClear( false ) }>{ __( 'Cancel', 'wee-builder' ) }</button>
								<button
									type="button"
									className="wee-button wee-repeater__confirm-delete"
									onClick={ () => {
										commit( items.slice( 0, limits.min ), flags.slice( 0, limits.min ) );
										setConfirmClear( false );
									} }
								>
									{ __( 'Delete all', 'wee-builder' ) }
								</button>
							</div>
						</div>
					</div>
				) : null }
			</fieldset>
		);
	};
}
