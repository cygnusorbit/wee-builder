/**
 * Dropdown: a button + listbox that replaces the native <select> so the
 * menu can match Elementor's (rounded dark paper, 32px rows, scroll at 160px).
 * options: [{ value, label, group? }]. Menu is inline + position:fixed so the
 * scoped --v4-* variables apply; closes on Escape, outside click, scroll, resize.
 */
import { useEffect, useId, useRef, useState } from '@wordpress/element';

const MENU_MAX = 160;

function place( trigger ) {
	const r = trigger.getBoundingClientRect();
	const below = window.innerHeight - r.bottom;
	const up = below < MENU_MAX + 8 && r.top > below;
	const style = { minWidth: r.width };
	if ( r.left + Math.max( r.width, 160 ) > window.innerWidth - 8 ) {
		style.right = Math.max( 8, window.innerWidth - r.right );
	} else {
		style.left = r.left;
	}
	if ( up ) {
		style.bottom = window.innerHeight - r.top + 2;
	} else {
		style.top = r.bottom + 2;
	}
	return style;
}

export function Dropdown( { id, value, options, onChange, className = '', ariaLabel, title, bare = false, blank = '', searchable = false, searchPlaceholder = '', menuClass = '' } ) {
	const auto = useId();
	const uid = id || auto;
	const trigger = useRef( null );
	const menu = useRef( null );
	const [ open, setOpen ] = useState( false );
	const [ active, setActive ] = useState( -1 );
	const [ style, setStyle ] = useState( null );
	const [ query, setQuery ] = useState( '' );
	const search = useRef( null );
	const current = value === undefined || value === null ? '' : String( value );
	const index = options.findIndex( ( o ) => String( o.value ) === current );
	const label = index >= 0 ? options[ index ].label : current;
	const needle = searchable ? query.trim().toLowerCase() : '';
	const list = needle ? options.filter( ( o ) => String( o.label ).toLowerCase().includes( needle ) ) : options;

	const show = () => {
		setStyle( place( trigger.current ) );
		setQuery( '' );
		setActive( index >= 0 ? index : 0 );
		setOpen( true );
	};
	const close = ( focus ) => {
		setOpen( false );
		if ( focus && trigger.current ) {
			trigger.current.focus();
		}
	};
	const choose = ( i ) => {
		const o = list[ i ];
		if ( o ) {
			if ( String( o.value ) !== current ) {
				onChange( o.value );
			}
		}
		close( true );
	};

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const away = ( e ) => {
			if ( ! menu.current?.contains( e.target ) && ! trigger.current?.contains( e.target ) ) {
				close( false );
			}
		};
		const leave = ( e ) => {
			if ( ! menu.current?.contains( e.target ) ) {
				close( false );
			}
		};
		document.addEventListener( 'mousedown', away, true );
		window.addEventListener( 'scroll', leave, true );
		window.addEventListener( 'resize', leave );
		return () => {
			document.removeEventListener( 'mousedown', away, true );
			window.removeEventListener( 'scroll', leave, true );
			window.removeEventListener( 'resize', leave );
		};
	}, [ open ] );

	useEffect( () => {
		if ( open && menu.current && active >= 0 ) {
			const el = menu.current.querySelector( '[data-index="' + active + '"]' );
			if ( el && el.scrollIntoView ) {
				el.scrollIntoView( { block: 'nearest' } );
			}
		}
	}, [ open, active ] );

	useEffect( () => {
		if ( open && searchable && search.current ) {
			search.current.focus();
		}
	}, [ open, searchable ] );

	const onKey = ( e ) => {
		const last = list.length - 1;
		if ( e.key === ' ' && e.target === search.current ) {
			return;
		}
		if ( ! open ) {
			if ( [ 'ArrowDown', 'ArrowUp', 'Enter', ' ' ].includes( e.key ) ) {
				e.preventDefault();
				show();
			}
			return;
		}
		if ( e.key === 'Escape' ) {
			e.preventDefault();
			e.stopPropagation();
			close( true );
		} else if ( e.key === 'ArrowDown' ) {
			e.preventDefault();
			setActive( Math.min( last, active + 1 ) );
		} else if ( e.key === 'ArrowUp' ) {
			e.preventDefault();
			setActive( Math.max( 0, active - 1 ) );
		} else if ( e.key === 'Home' ) {
			e.preventDefault();
			setActive( 0 );
		} else if ( e.key === 'End' ) {
			e.preventDefault();
			setActive( last );
		} else if ( e.key === 'Enter' || e.key === ' ' ) {
			e.preventDefault();
			choose( active );
		} else if ( e.key === 'Tab' ) {
			close( false );
		}
	};

	let lastGroup;
	return (
		<>
			<button
				ref={ trigger }
				id={ uid }
				type="button"
				role="combobox"
				className={ ( bare ? 'wee-dd wee-dd--bare ' : 'wee-select wee-dd ' ) + className }
				aria-haspopup="listbox"
				aria-expanded={ open ? 'true' : 'false' }
				aria-controls={ open ? uid + '-menu' : undefined }
				aria-label={ ariaLabel }
				title={ title }
				data-value={ current }
				onClick={ () => ( open ? close( false ) : show() ) }
				onKeyDown={ onKey }
			>
				{ bare ? null : <span className="wee-dd__text">{ label === '' ? blank : label }</span> }
			</button>
			{ open ? (
				<ul ref={ menu } id={ uid + '-menu' } role="listbox" className={ 'wee-dd__menu' + ( menuClass ? ' ' + menuClass : '' ) } style={ style } aria-labelledby={ uid }>
					{ searchable ? (
						<li role="presentation" className="wee-dd__search">
							<input
								ref={ search }
								type="text"
								className="wee-dd__search-input"
								value={ query }
								placeholder={ searchPlaceholder }
								aria-label={ searchPlaceholder }
								autoComplete="off"
								onChange={ ( e ) => {
									setQuery( e.target.value );
									setActive( 0 );
								} }
								onKeyDown={ onKey }
							/>
						</li>
					) : null }
					{ list.map( ( o, i ) => {
						const head = o.group && o.group !== lastGroup ? <li key={ 'g' + o.group } role="presentation" className="wee-dd__group">{ o.group }</li> : null;
						lastGroup = o.group;
						return [
							head,
							<li
								key={ String( o.value ) + ':' + i }
								role="option"
								data-index={ i }
								data-value={ String( o.value ) }
								aria-selected={ String( o.value ) === current ? 'true' : 'false' }
								className={ 'wee-dd__item' + ( String( o.value ) === current ? ' is-selected' : '' ) + ( i === active ? ' is-active' : '' ) }
								onMouseEnter={ () => setActive( i ) }
								onMouseDown={ ( e ) => e.preventDefault() }
								onClick={ () => choose( i ) }
							>
								{ o.label === '' ? blank : o.label }
							</li>,
						];
					} ) }
				</ul>
			) : null }
		</>
	);
}

export default Dropdown;
