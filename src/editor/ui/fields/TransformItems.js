/**
 * Transform items (Elementor v4 style): each item is a compact tag row
 * (drag, transform icon, "Move: 0px, 0px, 0px", hide, remove) that opens a
 * popover with Move / Scale / Rotate / Skew tabs. Storage stays a CSS string.
 */
import { __ } from '@wordpress/i18n';
import { useState, useRef, useEffect } from '@wordpress/element';
import { TRANSFORM_FNS } from '../../style/layers';
import { usePopPlace } from './popPlace';

export const svg = ( d, extra ) => (
	<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="currentColor">
		<path fillRule="evenodd" clipRule="evenodd" d={ d } />
		{ extra || null }
	</svg>
);
export const ICONS = {
	drag: 'M7.25 5a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Zm6 0a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Zm-6 7a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Zm6 0a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Zm-6 7a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Zm6 0a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Z',
	eye: 'M2.868 12C5.411 16.268 8.461 18.25 12 18.25s6.589-1.982 9.132-6.25C18.589 7.732 15.539 5.75 12 5.75S5.411 7.732 2.868 12Zm-1.519-.372C4.097 6.819 7.64 4.25 12 4.25s7.903 2.569 10.651 7.378a.75.75 0 0 1 0 .744C19.903 17.181 16.36 19.75 12 19.75s-7.903-2.569-10.651-7.378a.75.75 0 0 1 0-.744ZM12 10.75a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5ZM9.25 12a2.75 2.75 0 1 1 5.5 0 2.75 2.75 0 0 1-5.5 0Z',
	close: 'M18.53 5.47a.75.75 0 0 1 0 1.06l-12 12a.75.75 0 0 1-1.06-1.06l12-12a.75.75 0 0 1 1.06 0ZM5.47 5.47a.75.75 0 0 1 1.06 0l12 12a.75.75 0 1 1-1.06 1.06l-12-12a.75.75 0 0 1 0-1.06Z',
	tf: 'M14.853 5.301a6.2 6.2 0 0 0-5.573-.055.75.75 0 1 1-.56-1.392 7.7 7.7 0 0 1 6.72.066 7.7 7.7 0 0 1 3.73 9.6 7.7 7.7 0 0 1-2.67 3.73h3.05a.75.75 0 0 1 0 1.5h-5a.75.75 0 0 1-.75-.75V15a.75.75 0 0 1 1.5 0v3.24a6.2 6.2 0 0 0 1.95-3.39 6.2 6.2 0 0 0-3.85-5.55Z',
	x: 'M4 11.25h13.19l-3.72-3.72a.75.75 0 1 1 1.06-1.06l5 5a.75.75 0 0 1 0 1.06l-5 5a.75.75 0 1 1-1.06-1.06l3.72-3.72H4a.75.75 0 0 1 0-1.5Z',
	y: 'M11.25 4v13.19l-3.72-3.72a.75.75 0 1 0-1.06 1.06l5 5c.3.3.77.3 1.06 0l5-5a.75.75 0 1 0-1.06-1.06l-3.72 3.72V4a.75.75 0 0 0-1.5 0Z',
	z: 'M5.47 18.53a.75.75 0 0 1 0-1.06L15.94 7H9a.75.75 0 0 1 0-1.5h9c.41 0 .75.34.75.75v9a.75.75 0 0 1-1.5 0V8.06L6.53 18.53a.75.75 0 0 1-1.06 0Z',
};
const AXIS_ICON = { x: 'x', y: 'y', z: 'z' };
const UNIT_LABEL = { px: 'PX', deg: 'DEG', '': '' };

function Axis( { name, label, unit, value, step, onChange } ) {
	return (
		<div className="wee-tf__row">
			<span className="wee-tf__label">{ label }</span>
			<span className="wee-tf__box">
				<span className="wee-tf__ico">{ svg( ICONS[ AXIS_ICON[ name ] ] ) }</span>
				<input className="wee-tf__input" type="number" step={ step } aria-label={ label } value={ value === undefined ? '' : value } onChange={ ( e ) => onChange( e.target.value === '' ? 0 : parseFloat( e.target.value ) ) } />
				{ unit ? <span className="wee-tf__unit">{ UNIT_LABEL[ unit ] }</span> : null }
			</span>
		</div>
	);
}

export function TransformItems( { items, def, open, setOpen, commit, setKey } ) {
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
		<ol className="wee-tf" ref={ root }>
			{ items.map( ( { layer, off }, i ) => {
				const fn = TRANSFORM_FNS.find( ( f ) => f.fn === layer.fn );
				return (
					// eslint-disable-next-line react/no-array-index-key -- layers have no ids.
					<li key={ i } className={ 'wee-tf__item' + ( open === i ? ' is-open' : '' ) + ( off ? ' is-off' : '' ) }>
						<div className="wee-tf__tag">
							<span className="wee-tf__drag">{ svg( ICONS.drag ) }</span>
							<button type="button" className="wee-tf__title" aria-expanded={ open === i } onClick={ () => setOpen( open === i ? -1 : i ) }>
								<span className="wee-tf__ico">{ svg( ICONS.tf ) }</span>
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
							<div className="wee-tf__pop" role="dialog">
								{ layer.raw !== undefined ? (
									<div className="wee-tf__raw">
										<input className="wee-input" type="text" spellCheck="false" aria-label="CSS" value={ layer.raw } onChange={ ( e ) => setKey( i, 'raw', e.target.value ) } />
									</div>
								) : (
									<>
										<div className="wee-tf__tabs" role="tablist">
											{ TRANSFORM_FNS.map( ( f ) => (
												<button key={ f.fn } type="button" role="tab" aria-selected={ f.fn === layer.fn } className={ 'wee-tf__tab' + ( f.fn === layer.fn ? ' is-active' : '' ) } onClick={ () => f.fn !== layer.fn && setKey( i, 'fn', f.fn ) }>
													{ f.label }
												</button>
											) ) }
										</div>
										<div className="wee-tf__body">
											{ fn.keys.map( ( [ key, k, unit ] ) => (
												<Axis key={ key } name={ key } label={ fn.label + ' ' + k } unit={ unit } step={ fn.fn === 'scale' ? 0.1 : 1 } value={ layer[ key ] } onChange={ ( v ) => setKey( i, key, v ) } />
											) ) }
										</div>
									</>
								) }
							</div>
						) : null }
					</li>
				);
			} ) }
		</ol>
	);
}

export default TransformItems;
