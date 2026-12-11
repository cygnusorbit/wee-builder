/**
 * "Transform settings" popover (Elementor's sliders icon on the Transform row):
 * Origin X / Y (%) and Z (px) -> transformOrigin, Children perspective in px
 * -> perspective, and its Origin X / Y (%) -> perspectiveOrigin. Opening it
 * writes nothing; blank boxes show the CSS defaults as placeholders.
 */
import { __ } from '@wordpress/i18n';
import { useId, useRef, useState, useEffect, useLayoutEffect } from '@wordpress/element';
import { uiIcon } from '../../icons/ui-icons';
import { parseOrigin, originString, parsePerspective, perspectiveString } from '../../style/origin';

const WIDTH = 270;

function Box( { label, unit, value, placeholder, onChange } ) {
	const id = useId();
	return (
		<div className="wee-field wee-field--row">
			<label className="wee-field__label" htmlFor={ id }>
				{ label }
			</label>
			<div className="wee-field__control">
				<span className="wee-number">
					<input
						id={ id }
						className="wee-input"
						type="number"
						step="any"
						placeholder={ placeholder }
						value={ value === '' || value === undefined ? '' : value }
						onChange={ ( e ) => onChange( e.target.value === '' ? '' : parseFloat( e.target.value ) ) }
					/>
					<span className="wee-number__unit">{ unit }</span>
				</span>
			</div>
		</div>
	);
}

function Raw( { label, value, onChange } ) {
	const id = useId();
	return (
		<div className="wee-field wee-field--row">
			<label className="wee-field__label" htmlFor={ id }>
				{ label }
			</label>
			<div className="wee-field__control">
				<input id={ id } className="wee-input" type="text" spellCheck="false" value={ value } onChange={ ( e ) => onChange( e.target.value ) } />
			</div>
		</div>
	);
}

export function TransformSettings( { own, onPatch } ) {
	const [ open, setOpen ] = useState( false );
	const [ pos, setPos ] = useState( { left: 8, top: 8 } );
	const btn = useRef( null );
	const pop = useRef( null );
	const origin = parseOrigin( own.transformOrigin, true );
	const pOrigin = parseOrigin( own.perspectiveOrigin, false );
	const perspective = parsePerspective( own.perspective );

	useLayoutEffect( () => {
		if ( ! open || ! btn.current ) {
			return;
		}
		const r = btn.current.getBoundingClientRect();
		const w = Math.min( WIDTH, window.innerWidth - 16 );
		const h = pop.current ? pop.current.offsetHeight || 300 : 300;
		let top = r.bottom + 6;
		if ( top + h > window.innerHeight - 8 ) {
			top = Math.max( 8, r.top - h - 6 );
		}
		setPos( { left: Math.max( 8, Math.min( r.right - w, window.innerWidth - w - 8 ) ), top } );
	}, [ open ] );

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		if ( pop.current ) {
			pop.current.focus();
		}
		const doc = btn.current.ownerDocument;
		const away = ( e ) => {
			if ( pop.current && ! pop.current.contains( e.target ) && ! ( btn.current && btn.current.contains( e.target ) ) ) {
				setOpen( false );
			}
		};
		const scrolled = ( e ) => {
			if ( ! pop.current || ! pop.current.contains( e.target ) ) {
				setOpen( false );
			}
		};
		doc.addEventListener( 'pointerdown', away, true );
		doc.addEventListener( 'scroll', scrolled, true );
		window.addEventListener( 'resize', scrolled );
		return () => {
			doc.removeEventListener( 'pointerdown', away, true );
			doc.removeEventListener( 'scroll', scrolled, true );
			window.removeEventListener( 'resize', scrolled );
		};
	}, [ open ] );

	const close = () => {
		setOpen( false );
		if ( btn.current ) {
			btn.current.focus();
		}
	};
	const setOrigin = ( part, v ) => onPatch( 'transformOrigin', originString( { ...origin, [ part ]: v }, true ) );
	const setPOrigin = ( part, v ) => onPatch( 'perspectiveOrigin', originString( { ...pOrigin, [ part ]: v }, false ) );
	const set1 = ( key ) => ( v ) => onPatch( key, v );

	return (
		<>
			<button
				ref={ btn }
				type="button"
				className={ 'wee-icon-button wee-layers__settings' + ( own.transformOrigin || own.perspective || own.perspectiveOrigin ? ' has-value' : '' ) }
				aria-label={ __( 'Transform settings', 'wee-builder' ) }
				aria-haspopup="dialog"
				aria-expanded={ open ? 'true' : 'false' }
				onClick={ () => setOpen( ( o ) => ! o ) }
			>
				{ uiIcon( 'sliders' ) }
			</button>
			{ open ? (
				<div
					ref={ pop }
					className="wee-cp-pop wee-tsettings"
					role="dialog"
					aria-label={ __( 'Transform settings', 'wee-builder' ) }
					tabIndex={ -1 }
					style={ { left: pos.left, top: pos.top, width: WIDTH } }
					onKeyDown={ ( e ) => {
						if ( e.key === 'Escape' ) {
							e.stopPropagation();
							close();
						}
					} }
				>
					<div className="wee-tsettings__head">
						<span>{ __( 'Transform settings', 'wee-builder' ) }</span>
						<button type="button" className="wee-icon-button" aria-label={ __( 'Close', 'wee-builder' ) } onClick={ close }>
							{ uiIcon( 'close' ) }
						</button>
					</div>
					<div className="wee-tsettings__group">
						<p className="wee-tsettings__title">{ __( 'Transform', 'wee-builder' ) }</p>
						{ origin ? (
							<>
								<Box label={ __( 'Origin X', 'wee-builder' ) } unit="%" placeholder="50" value={ origin.x } onChange={ ( v ) => setOrigin( 'x', v ) } />
								<Box label={ __( 'Origin Y', 'wee-builder' ) } unit="%" placeholder="50" value={ origin.y } onChange={ ( v ) => setOrigin( 'y', v ) } />
								<Box label={ __( 'Origin Z', 'wee-builder' ) } unit="px" placeholder="0" value={ origin.z } onChange={ ( v ) => setOrigin( 'z', v ) } />
							</>
						) : (
							<Raw label={ __( 'Origin', 'wee-builder' ) } value={ own.transformOrigin || '' } onChange={ set1( 'transformOrigin' ) } />
						) }
					</div>
					<div className="wee-tsettings__group">
						<p className="wee-tsettings__title">{ __( 'Children perspective', 'wee-builder' ) }</p>
						{ perspective !== null ? (
							<Box label={ __( 'Perspective', 'wee-builder' ) } unit="px" placeholder="0" value={ perspective } onChange={ ( v ) => onPatch( 'perspective', perspectiveString( v ) ) } />
						) : (
							<Raw label={ __( 'Perspective', 'wee-builder' ) } value={ own.perspective || '' } onChange={ set1( 'perspective' ) } />
						) }
						{ pOrigin ? (
							<>
								<Box label={ __( 'Origin X', 'wee-builder' ) } unit="%" placeholder="50" value={ pOrigin.x } onChange={ ( v ) => setPOrigin( 'x', v ) } />
								<Box label={ __( 'Origin Y', 'wee-builder' ) } unit="%" placeholder="50" value={ pOrigin.y } onChange={ ( v ) => setPOrigin( 'y', v ) } />
							</>
						) : (
							<Raw label={ __( 'Perspective origin', 'wee-builder' ) } value={ own.perspectiveOrigin || '' } onChange={ set1( 'perspectiveOrigin' ) } />
						) }
					</div>
				</div>
			) : null }
		</>
	);
}

export default TransformSettings;
