/**
 * "More Icon" (wee-patch-1317): every Font Awesome Free icon in a dialog, one
 * set at a time with a search box on top, as Avada's Icon Select. The sets
 * are the plugin's own assets/icons files, read the first time they are shown.
 */
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Modal } from '../Modal';
import { iconLabel } from '../../icons/lucide';

export const ICON_SETS = [
	{ key: 'solid', label: __( 'Solid', 'wee-builder' ) },
	{ key: 'regular', label: __( 'Regular', 'wee-builder' ) },
	{ key: 'brands', label: __( 'Brands', 'wee-builder' ) },
];

const cache = {};

export function loadIconSet( baseUrl, set ) {
	const url = baseUrl + 'fontawesome-free-' + set + '.json';
	if ( ! cache[ url ] ) {
		cache[ url ] = window.fetch( url, { credentials: 'same-origin' } ).then( ( response ) => {
			if ( ! response.ok ) {
				throw new Error( String( response.status ) );
			}
			return response.json();
		} );
		cache[ url ].catch( () => delete cache[ url ] );
	}
	return cache[ url ];
}

/** Set name of a `fa-<set>-<name>` slug, or ''. */
export function iconSetOf( slug ) {
	const found = /^fa-(solid|regular|brands)-/.exec( String( slug ) );
	return found ? found[ 1 ] : '';
}

/** { set, icons (name => path data) | null, failed } for one set ('' = none). */
export function useIconSet( baseUrl, set ) {
	const [ state, setState ] = useState( { set: '', icons: null, failed: false } );
	useEffect( () => {
		let live = true;
		if ( set && baseUrl ) {
			loadIconSet( baseUrl, set ).then(
				( icons ) => live && setState( { set, icons, failed: false } ),
				() => live && setState( { set, icons: null, failed: true } )
			);
		}
		return () => {
			live = false;
		};
	}, [ baseUrl, set ] );
	return state.set === set ? state : { set, icons: null, failed: false };
}

export function FaIcon( { d, size } ) {
	return (
		<svg viewBox="0 0 24 24" width={ size } height={ size } fill="currentColor" aria-hidden="true" focusable="false">
			<path d={ d } />
		</svg>
	);
}

/** An icon of an uploaded set (wee-patch-1318): Icomoon paths on a 1024 grid. */
export function CustomIcon( { icon, size } ) {
	const width = icon.width || 1024;
	return (
		<svg viewBox={ '0 0 ' + width + ' 1024' } width={ size } height={ size } fill="currentColor" aria-hidden="true" focusable="false">
			{ icon.paths.map( ( d, i ) => (
				<path key={ i } d={ d } />
			) ) }
		</svg>
	);
}

/** The uploaded icon a `custom-<set>-<name>` slug points at, or undefined. */
export function findCustomIcon( custom, slug ) {
	const found = /^custom-(\d+)-(.+)$/.exec( String( slug ) );
	const set = found && custom.find( ( s ) => s.id === Number( found[ 1 ] ) );
	return set ? set.icons.find( ( i ) => i.name === found[ 2 ] ) : undefined;
}

export function IconLibrary( { baseUrl, custom = [], value, onSelect, onClose } ) {
	const chosen = /^custom-(\d+)-/.exec( String( value ) );
	const [ tab, setSet ] = useState( chosen && findCustomIcon( custom, value ) ? 'custom-' + chosen[ 1 ] : iconSetOf( value ) || 'solid' );
	const [ query, setQuery ] = useState( '' );
	const own = custom.find( ( s ) => 'custom-' + s.id === tab );
	const set = own ? '' : tab;
	const { icons, failed } = useIconSet( baseUrl, set );
	const q = query.trim().toLowerCase().replace( /\s+/g, '-' );
	const all = own ? own.icons.map( ( i ) => i.name ) : Object.keys( icons || {} );
	const names = all.filter( ( n ) => ! q || n.includes( q ) );
	const tabs = [ ...ICON_SETS, ...custom.map( ( s ) => ( { key: 'custom-' + s.id, label: s.label } ) ) ];
	return (
		<Modal title={ __( 'Select Icon', 'wee-builder' ) } onClose={ onClose } className="wee-modal--icons">
			<button type="button" className="wee-iconlib__close" aria-label={ __( 'Close', 'wee-builder' ) } onClick={ onClose }>
				&times;
			</button>
			<input
				className="wee-input"
				type="search"
				data-autofocus
				placeholder={ __( 'Search Icons', 'wee-builder' ) }
				aria-label={ __( 'Search Icons', 'wee-builder' ) }
				value={ query }
				onChange={ ( e ) => setQuery( e.target.value ) }
			/>
			<div className="wee-iconlib__tabs" role="tablist">
				{ tabs.map( ( s ) => (
					<button
						key={ s.key }
						type="button"
						role="tab"
						aria-selected={ s.key === tab ? 'true' : 'false' }
						className={ 'wee-iconlib__tab' + ( s.key === tab ? ' is-active' : '' ) }
						onClick={ () => setSet( s.key ) }
					>
						{ s.label }
					</button>
				) ) }
			</div>
			<div className="wee-iconlib__grid" role="listbox" aria-label={ __( 'Select Icon', 'wee-builder' ) }>
				{ names.map( ( name ) => {
					const slug = own ? tab + '-' + name : 'fa-' + set + '-' + name;
					return (
						<button
							key={ slug }
							type="button"
							role="option"
							aria-selected={ slug === value ? 'true' : 'false' }
							title={ iconLabel( name ) }
							aria-label={ iconLabel( name ) }
							className={ 'wee-iconlib__item' + ( slug === value ? ' is-selected' : '' ) }
							onClick={ () => onSelect( slug ) }
						>
							{ own ? <CustomIcon icon={ own.icons.find( ( i ) => i.name === name ) } size={ 18 } /> : <FaIcon d={ icons[ name ] } size={ 18 } /> }
						</button>
					);
				} ) }
			</div>
			{ ! names.length && (
				<p className="wee-modal__message" role="status">
					{ failed ? __( 'The icons could not be loaded.', 'wee-builder' ) : icons || own ? __( 'No icons found.', 'wee-builder' ) : __( 'Loading…', 'wee-builder' ) }
				</p>
			) }
		</Modal>
	);
}

export default IconLibrary;
