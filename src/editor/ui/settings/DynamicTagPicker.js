/**
 * Dynamic tags popup (Elementor style): a header, a search box and the tags
 * grouped (Post, Site, ...). It is position:fixed and rendered inline so the
 * scoped --v4-* variables apply; it closes on Escape, outside click and close.
 * Arrow keys move, Enter picks.
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useId, useLayoutEffect, useRef, useState } from '@wordpress/element';

const ICON = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
		<ellipse cx="12" cy="5" rx="8" ry="3" />
		<path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
	</svg>
);

const CLOSE = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
		<path d="M6 6l12 12M18 6L6 18" />
	</svg>
);

/**
 * Tags grouped by their `group`, narrowed by a search text (label or group).
 *
 * @param {Array}  tags  Tags.
 * @param {string} query Search text.
 * @return {Array<{name:string,tags:Array}>} Groups in first-seen order.
 */
export function filterTagGroups( tags, query ) {
	const needle = String( query || '' ).trim().toLowerCase();
	const groups = [];
	( tags || [] ).forEach( ( t ) => {
		const hay = String( t.label ).toLowerCase() + ' ' + String( t.group || '' ).toLowerCase();
		if ( needle && ! hay.includes( needle ) ) {
			return;
		}
		const name = t.group || __( 'Other', 'wee-builder' );
		let group = groups.find( ( g ) => g.name === name );
		if ( ! group ) {
			group = { name, tags: [] };
			groups.push( group );
		}
		group.tags.push( t );
	} );
	return groups;
}

function place( anchor ) {
	const panel = anchor.closest( '.wee-settings' );
	const pr = panel ? panel.getBoundingClientRect() : { left: 0, right: window.innerWidth, width: window.innerWidth };
	const ar = anchor.getBoundingClientRect();
	const width = Math.max( 240, Math.min( 320, pr.width - 24 ) );
	const minLeft = pr.left + 12;
	const maxLeft = Math.max( minLeft, pr.right - 12 - width );
	const left = Math.round( Math.min( Math.max( ar.right - width, minLeft ), maxLeft ) );
	const below = window.innerHeight - ar.bottom - 14;
	const above = ar.top - 14;
	const up = below < 240 && above > below;
	const style = { left, width, maxHeight: Math.max( 180, Math.min( 400, up ? above : below ) ) };
	if ( up ) {
		style.bottom = Math.round( window.innerHeight - ar.top + 6 );
	} else {
		style.top = Math.round( ar.bottom + 6 );
	}
	return style;
}

export function DynamicTagPicker( { tags, current, anchorRef, onPick, onClose } ) {
	const uid = useId();
	const root = useRef( null );
	const input = useRef( null );
	const closeRef = useRef( onClose );
	closeRef.current = onClose;
	const [ query, setQuery ] = useState( '' );
	const [ style, setStyle ] = useState( null );
	const groups = filterTagGroups( tags, query );
	const flat = groups.flatMap( ( g ) => g.tags );
	const [ active, setActive ] = useState( () => Math.max( 0, ( tags || [] ).findIndex( ( t ) => t.slug === current ) ) );
	const at = Math.min( active, flat.length - 1 );

	useLayoutEffect( () => {
		const go = ( e ) => {
			if ( e && root.current && root.current.contains( e.target ) ) {
				return;
			}
			if ( anchorRef.current ) {
				setStyle( place( anchorRef.current ) );
			}
		};
		go();
		window.addEventListener( 'resize', go );
		document.addEventListener( 'scroll', go, true );
		return () => {
			window.removeEventListener( 'resize', go );
			document.removeEventListener( 'scroll', go, true );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- place once, then follow scroll/resize.
	}, [] );

	useEffect( () => {
		if ( input.current ) {
			input.current.focus();
		}
		const down = ( e ) => {
			const t = e.target;
			const host = root.current && root.current.closest( '.wee-dynamic' );
			if ( ( root.current && root.current.contains( t ) ) || ( host && host.contains( t ) ) || ( anchorRef.current && anchorRef.current.contains( t ) ) ) {
				return;
			}
			closeRef.current( false );
		};
		document.addEventListener( 'pointerdown', down, true );
		return () => document.removeEventListener( 'pointerdown', down, true );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- once.
	}, [] );

	useEffect( () => {
		const el = root.current && root.current.querySelector( '.wee-dyn-pop__item.is-active' );
		if ( el && el.scrollIntoView ) {
			el.scrollIntoView( { block: 'nearest' } );
		}
	}, [ at ] );

	const onKey = ( e ) => {
		if ( e.key === 'Escape' ) {
			e.preventDefault();
			e.stopPropagation();
			onClose( true );
		} else if ( e.key === 'ArrowDown' && flat.length ) {
			e.preventDefault();
			setActive( ( at + 1 ) % flat.length );
		} else if ( e.key === 'ArrowUp' && flat.length ) {
			e.preventDefault();
			setActive( ( at - 1 + flat.length ) % flat.length );
		} else if ( e.key === 'Enter' ) {
			e.preventDefault();
			if ( flat[ at ] ) {
				onPick( flat[ at ].slug );
			}
		}
	};

	return (
		<div ref={ root } className="wee-dyn-pop" role="dialog" aria-label={ __( 'Dynamic tags', 'wee-builder' ) } style={ style || { visibility: 'hidden' } } onKeyDown={ onKey }>
			<div className="wee-dyn-pop__head">
				<span className="wee-dyn-pop__title">
					{ ICON }
					{ __( 'Dynamic tags', 'wee-builder' ) }
				</span>
				<button type="button" className="wee-dyn-pop__close" aria-label={ __( 'Close', 'wee-builder' ) } onClick={ () => onClose( true ) }>
					{ CLOSE }
				</button>
			</div>
			<div className="wee-dyn-pop__search">
				<input
					ref={ input }
					type="text"
					className="wee-dyn-pop__input"
					role="combobox"
					aria-expanded="true"
					aria-controls={ uid + '-list' }
					aria-activedescendant={ flat.length ? uid + '-o' + at : undefined }
					aria-label={ __( 'Search dynamic tags', 'wee-builder' ) }
					placeholder={ __( 'Search dynamic tags…', 'wee-builder' ) }
					autoComplete="off"
					value={ query }
					onChange={ ( e ) => {
						setQuery( e.target.value );
						setActive( 0 );
					} }
				/>
			</div>
			<ul className="wee-dyn-pop__list" role="listbox" id={ uid + '-list' }>
				{ groups.length ? (
					groups.flatMap( ( g ) => [
						<li key={ 'g-' + g.name } className="wee-dyn-pop__group" role="presentation">
							{ g.name }
						</li>,
						...g.tags.map( ( t ) => {
							const i = flat.indexOf( t );
							return (
								<li
									key={ t.slug }
									id={ uid + '-o' + i }
									role="option"
									aria-selected={ t.slug === current }
									className={ 'wee-dyn-pop__item' + ( i === at ? ' is-active' : '' ) + ( t.slug === current ? ' is-selected' : '' ) }
									onMouseEnter={ () => setActive( i ) }
									onClick={ () => onPick( t.slug ) }
								>
									{ t.label }
								</li>
							);
						} ),
					] )
				) : (
					<li className="wee-dyn-pop__empty" role="presentation">
						{ __( 'No dynamic tags found', 'wee-builder' ) }
					</li>
				) }
			</ul>
		</div>
	);
}

export default DynamicTagPicker;
