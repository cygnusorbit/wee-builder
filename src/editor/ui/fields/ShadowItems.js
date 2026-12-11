/**
 * Box shadow items (Elementor v4 style): a tag row ("Outset: 0px 0px 10px 0px"
 * with a colour swatch, hide, remove) that opens a popover with Color,
 * Position, Horizontal, Vertical, Blur and Spread. Storage stays a CSS string.
 */
import { __ } from '@wordpress/i18n';
import { useRef, useEffect } from '@wordpress/element';
import { Dropdown } from './Dropdown';
import { usePopPlace } from './popPlace';
import { svg, ICONS } from './TransformItems';

const toHex = ( c ) => {
	const m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec( c || '' );
	if ( m ) {
		return '#' + [ m[ 1 ], m[ 2 ], m[ 3 ] ].map( ( v ) => Number( v ).toString( 16 ).padStart( 2, '0' ) ).join( '' );
	}
	return /^#[0-9a-f]{6}$/i.test( c || '' ) ? c : '#000000';
};
const fromHex = ( hex, prev ) => {
	const a = /^rgba\(.*,\s*([\d.]+)\s*\)$/i.exec( prev || '' );
	if ( ! a || Number( a[ 1 ] ) >= 1 ) {
		return hex;
	}
	const n = parseInt( hex.slice( 1 ), 16 );
	return 'rgba(' + ( ( n >> 16 ) & 255 ) + ', ' + ( ( n >> 8 ) & 255 ) + ', ' + ( n & 255 ) + ', ' + a[ 1 ] + ')';
};

function Num( { label, value, onChange, min } ) {
	return (
		<div className="wee-sh__cell">
			<span className="wee-sh__label">{ label }</span>
			<span className="wee-tf__box wee-sh__box">
				<input className="wee-tf__input" type="number" step="1" min={ min } aria-label={ label } value={ value === undefined ? '' : value } onChange={ ( e ) => onChange( e.target.value === '' ? 0 : parseFloat( e.target.value ) ) } />
				<span className="wee-tf__unit">PX</span>
			</span>
		</div>
	);
}

export function ShadowItems( { items, def, open, setOpen, commit, setKey } ) {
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
		<ol className="wee-tf wee-sh" ref={ root }>
			{ items.map( ( { layer, off }, i ) => (
				// eslint-disable-next-line react/no-array-index-key -- layers have no ids.
				<li key={ i } className={ 'wee-tf__item' + ( open === i ? ' is-open' : '' ) + ( off ? ' is-off' : '' ) }>
					<div className="wee-tf__tag">
						<button type="button" className="wee-tf__title wee-sh__title" aria-expanded={ open === i } onClick={ () => setOpen( open === i ? -1 : i ) }>
							<span className="wee-sh__swatch" style={ { background: layer.raw !== undefined ? 'transparent' : layer.color } } />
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
						<div className="wee-tf__pop wee-sh__pop" role="dialog">
							{ layer.raw !== undefined ? (
								<div className="wee-tf__raw">
									<input className="wee-input" type="text" spellCheck="false" aria-label="CSS" value={ layer.raw } onChange={ ( e ) => setKey( i, 'raw', e.target.value ) } />
								</div>
							) : (
								<div className="wee-sh__grid">
									<div className="wee-sh__cell">
										<span className="wee-sh__label">{ __( 'Color', 'wee-builder' ) }</span>
										<span className="wee-sh__color">
											<label className="wee-sh__sw" style={ { background: layer.color } }>
												<input type="color" aria-label={ __( 'Color', 'wee-builder' ) } value={ toHex( layer.color ) } onChange={ ( e ) => setKey( i, 'color', fromHex( e.target.value, layer.color ) ) } />
											</label>
											<input className="wee-sh__text" type="text" spellCheck="false" aria-label={ __( 'Color value', 'wee-builder' ) } value={ layer.color || '' } onChange={ ( e ) => setKey( i, 'color', e.target.value ) } />
										</span>
									</div>
									<div className="wee-sh__cell">
										<span className="wee-sh__label">{ __( 'Position', 'wee-builder' ) }</span>
										<Dropdown
											className="wee-sh__select"
											ariaLabel={ __( 'Position', 'wee-builder' ) }
											value={ layer.inset ? 'inset' : 'outset' }
											options={ [ { value: 'outset', label: __( 'Outset', 'wee-builder' ) }, { value: 'inset', label: __( 'Inset', 'wee-builder' ) } ] }
											onChange={ ( v ) => setKey( i, 'inset', v === 'inset' ) }
										/>
									</div>
									<Num label={ __( 'Horizontal', 'wee-builder' ) } value={ layer.x } onChange={ ( v ) => setKey( i, 'x', v ) } />
									<Num label={ __( 'Vertical', 'wee-builder' ) } value={ layer.y } onChange={ ( v ) => setKey( i, 'y', v ) } />
									<Num label={ __( 'Blur', 'wee-builder' ) } min={ 0 } value={ layer.blur } onChange={ ( v ) => setKey( i, 'blur', v ) } />
									<Num label={ __( 'Spread', 'wee-builder' ) } value={ layer.spread } onChange={ ( v ) => setKey( i, 'spread', v ) } />
								</div>
							) }
						</div>
					) : null }
				</li>
			) ) }
		</ol>
	);
}

export default ShadowItems;
