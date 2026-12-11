/**
 * Filter items (Elementor v4 style): tag row "Blur: 0px" that opens a popover
 * with Filter (type) and its value (Radius / Amount / Angle).
 */
import { __ } from '@wordpress/i18n';
import { useRef, useEffect } from '@wordpress/element';
import { Dropdown } from './Dropdown';
import { usePopPlace } from './popPlace';
import { svg, ICONS } from './TransformItems';
import { FILTER_FNS } from '../../style/layers';

export function FilterItems( { items, def, open, setOpen, commit, setKey } ) {
	const root = useRef( null );
	usePopPlace( root, open );
	useEffect( () => {
		if ( open < 0 ) {
			return undefined;
		}
		const away = ( e ) => {
			if ( root.current && ! root.current.contains( e.target ) ) {
				setOpen( -1 );
			}
		};
		document.addEventListener( 'pointerdown', away, true );
		return () => document.removeEventListener( 'pointerdown', away, true );
	}, [ open, setOpen ] );
	return (
		<ol className="wee-tf wee-tr wee-fl" ref={ root }>
			{ items.map( ( { layer, off }, i ) => (
				// eslint-disable-next-line react/no-array-index-key -- layers have no ids.
				<li key={ i } className={ 'wee-tf__item' + ( open === i ? ' is-open' : '' ) + ( off ? ' is-off' : '' ) }>
					<div className="wee-tf__tag">
						<button type="button" className="wee-tf__title wee-tr__title" aria-expanded={ open === i } onClick={ () => setOpen( open === i ? -1 : i ) }>
							<span className="wee-tf__text">{ def.summary( layer ) }</span>
						</button>
						<button type="button" className="wee-tf__btn" aria-pressed={ off } aria-label={ off ? __( 'Show', 'wee-builder' ) : __( 'Hide', 'wee-builder' ) } title={ off ? __( 'Show', 'wee-builder' ) : __( 'Hide', 'wee-builder' ) } onClick={ () => commit( items.map( ( x, j ) => ( j === i ? { ...x, off: ! x.off } : x ) ) ) }>
							{ svg( ICONS.eye ) }
						</button>
						<button type="button" className="wee-tf__btn" aria-label={ __( 'Remove', 'wee-builder' ) } title={ __( 'Remove', 'wee-builder' ) } onClick={ () => { commit( items.filter( ( x, j ) => j !== i ) ); setOpen( -1 ); } }>
							{ svg( ICONS.close ) }
						</button>
					</div>
					{ open === i ? (
						<div className="wee-tf__pop wee-tr__pop wee-fl__pop" role="dialog">
							{ layer.raw !== undefined ? (
								<div className="wee-tf__raw">
									<input className="wee-input" type="text" spellCheck="false" aria-label="CSS" value={ layer.raw } onChange={ ( e ) => setKey( i, 'raw', e.target.value ) } />
								</div>
							) : (
								<div className="wee-tf__body">
									<div className="wee-tf__row">
										<span className="wee-tf__label">{ __( 'Filter', 'wee-builder' ) }</span>
										<Dropdown
											className="wee-tr__select"
											ariaLabel={ __( 'Filter', 'wee-builder' ) }
											value={ layer.fn }
											options={ FILTER_FNS.map( ( f ) => ( { value: f.fn, label: f.label } ) ) }
											onChange={ ( v ) => setKey( i, 'fn', v ) }
										/>
									</div>
									<div className="wee-tf__row">
										<span className="wee-tf__label">{ ( FILTER_FNS.find( ( f ) => f.fn === layer.fn ) || FILTER_FNS[ 0 ] ).field }</span>
										<span className="wee-tf__box">
											<input className="wee-tf__input" type="number" step="1" min={ ( FILTER_FNS.find( ( f ) => f.fn === layer.fn ) || FILTER_FNS[ 0 ] ).min } max={ ( FILTER_FNS.find( ( f ) => f.fn === layer.fn ) || FILTER_FNS[ 0 ] ).max } aria-label={ __( 'Value', 'wee-builder' ) } value={ layer.value === undefined ? '' : layer.value } onChange={ ( e ) => setKey( i, 'value', e.target.value === '' ? 0 : parseFloat( e.target.value ) ) } />
											<span className="wee-tf__unit">{ ( FILTER_FNS.find( ( f ) => f.fn === layer.fn ) || FILTER_FNS[ 0 ] ).unit.toUpperCase() }</span>
										</span>
									</div>
								</div>
							) }
						</div>
					) : null }
				</li>
			) ) }
		</ol>
	);
}

export default FilterItems;
