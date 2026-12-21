/**
 * "Dynamic" control under a content field: bind the field to a dynamic tag
 * (post title, featured image, custom field, ...) that an add-on registers
 * (config.dynamicTags). The binding lives in `node.advanced.dynamic[ key ]`
 * as `{ tag, args }`; the static value stays stored and returns when the
 * binding is removed. Nothing renders when no add-on offers tags.
 */
import { __ } from '@wordpress/i18n';
import { useId, useRef, useState } from '@wordpress/element';
import { FieldWrap } from '../fields/FieldWrap';
import { DynamicTagPicker } from './DynamicTagPicker';

const DB_ICON = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
		<ellipse cx="12" cy="5" rx="8" ry="3" />
		<path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
	</svg>
);

const SLIDERS_ICON = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
		<path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
		<circle cx="16" cy="7" r="2" />
		<circle cx="8" cy="17" r="2" />
	</svg>
);

const X_ICON = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
		<path d="M6 6l12 12M18 6L6 18" />
	</svg>
);

const RETURNS_FOR_FIELD = {
	text: 'text',
	textarea: 'text',
	richtext: 'text',
	url: 'url',
	link: 'url',
	image: 'image',
};

/**
 * Tags that can feed a field type.
 *
 * @param {Array}  tags      config.dynamicTags.
 * @param {string} fieldType Schema field type.
 * @return {Array} Compatible tags (empty for types that cannot be bound).
 */
export function tagsForField( tags, fieldType ) {
	const returns = RETURNS_FOR_FIELD[ fieldType ];
	return returns ? ( tags || [] ).filter( ( t ) => t.returns === returns ) : [];
}

/**
 * The `dynamic` map after setting or removing one field's binding.
 *
 * @param {Object|undefined} current Current map.
 * @param {string}           key     Field key.
 * @param {Object|null}      binding `{ tag, args }` or null to remove.
 * @return {Object} New map.
 */
export function nextDynamic( current, key, binding ) {
	const next = { ...( current && typeof current === 'object' ? current : {} ) };
	if ( binding ) {
		next[ key ] = binding;
	} else {
		delete next[ key ];
	}
	return next;
}

/**
 * Bind a field to a dynamic tag. Unbound: a "Dynamic tags" button (or the
 * field's own button, when `onOpenChange` and `anchorRef` are given) opens the
 * tag popup. Bound: a chip with the tag name (click to change), its settings
 * and a remove button.
 */
export function DynamicBinding( { field, tags, binding, onChange, open, onOpenChange, anchorRef } ) {
	const argsId = useId();
	const ownAnchor = useRef( null );
	const chipRef = useRef( null );
	const [ localOpen, setLocalOpen ] = useState( false );
	const [ argsOpen, setArgsOpen ] = useState( true );
	const controlled = typeof onOpenChange === 'function';
	const isOpen = controlled ? !! open : localOpen;
	const setOpen = controlled ? onOpenChange : setLocalOpen;
	const options = tagsForField( tags, field.type );
	if ( ! options.length ) {
		return null;
	}
	const current = binding && typeof binding.tag === 'string' ? binding.tag : '';
	const tag = options.find( ( t ) => t.slug === current ) || null;
	const bound = '' !== current;
	const anchor = anchorRef || ( bound ? chipRef : ownAnchor );
	const pick = ( slug ) => {
		if ( slug !== current ) {
			onChange( { tag: slug, args: {} } );
		}
		setOpen( false );
	};
	const close = ( refocus ) => {
		setOpen( false );
		if ( refocus && anchor.current && anchor.current.focus ) {
			anchor.current.focus();
		}
	};
	const setArg = ( key, value ) => onChange( { tag: current, args: { ...( binding.args || {} ), [ key ]: value } } );
	const picker = isOpen ? <DynamicTagPicker tags={ options } current={ current } anchorRef={ anchor } onPick={ pick } onClose={ close } /> : null;
	if ( ! bound && controlled ) {
		return picker;
	}
	return (
		<div className="wee-dynamic">
			{ bound ? (
				<div className="wee-dyn-chip" ref={ chipRef }>
					<button
						type="button"
						className={ 'wee-dyn-chip__name' + ( tag ? '' : ' is-missing' ) }
						aria-haspopup="dialog"
						aria-expanded={ isOpen }
						title={ __( 'Change dynamic tag', 'wee-builder' ) }
						onClick={ () => setOpen( ! isOpen ) }
					>
						{ DB_ICON }
						<span>{ tag ? tag.label : current }</span>
					</button>
					{ tag && tag.args.length ? (
						<button
							type="button"
							className="wee-dyn-chip__btn"
							aria-label={ __( 'Dynamic tag settings', 'wee-builder' ) }
							aria-expanded={ argsOpen }
							onClick={ () => setArgsOpen( ! argsOpen ) }
						>
							{ SLIDERS_ICON }
						</button>
					) : null }
					<button type="button" className="wee-dyn-chip__btn" aria-label={ __( 'Remove dynamic tag', 'wee-builder' ) } onClick={ () => onChange( null ) }>
						{ X_ICON }
					</button>
				</div>
			) : (
				<button ref={ ownAnchor } type="button" className="wee-dyn-add" aria-haspopup="dialog" aria-expanded={ isOpen } onClick={ () => setOpen( ! isOpen ) }>
					{ DB_ICON }
					<span>{ __( 'Dynamic tags', 'wee-builder' ) }</span>
				</button>
			) }
			{ tag && argsOpen
				? tag.args.map( ( a, i ) => (
						<FieldWrap key={ a.key } id={ argsId + i } label={ a.label }>
							<input
								id={ argsId + i }
								className="wee-input"
								type="text"
								value={ ( binding.args && binding.args[ a.key ] ) || '' }
								placeholder={ a.placeholder }
								onChange={ ( e ) => setArg( a.key, e.target.value ) }
							/>
						</FieldWrap>
				  ) )
				: null }
			{ picker }
		</div>
	);
}

export default DynamicBinding;
