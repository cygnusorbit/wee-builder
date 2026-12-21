/**
 * Color (Elementor v4 look): a checkerboard swatch and a text box (hex,
 * rgb(), hsl(), var(--wee-*), transparent, named). The swatch opens a popover
 * with the colour picker: area, hue, opacity, HEX/RGB/HSL and the global
 * colours (and theme colours) as swatches that apply
 * `var(--wee-color-<slug>)`. Escape or a click outside closes it.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useId, useRef, useState, useEffect, useLayoutEffect } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { ColorPicker } from './ColorPicker';
import { useGlobalStyles } from '../../globalStyles/context';
import { GlobalSwatches, colorSwatches, resolveColor } from './GlobalSwatches';
import { parseColor, formatColor, detectFormat } from '../../style/color';

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const WIDTH = 294;

export function toSwatch( value ) {
	if ( typeof value !== 'string' || ! HEX.test( value.trim() ) ) {
		return '#000000';
	}
	const v = value.trim().toLowerCase();
	return v.length === 4 ? '#' + v[ 1 ] + v[ 1 ] + v[ 2 ] + v[ 2 ] + v[ 3 ] + v[ 3 ] : v;
}

export function ColorField( { field, value, onChange, placeholder, indicator } ) {
	const id = useId();
	const text = typeof value === 'string' ? value : '';
	const swatches = colorSwatches( useGlobalStyles() );
	const shown = resolveColor( swatches, text || placeholder || '' );
	// A global / theme colour shows its name, not var(--wee-color-...).
	const tokenName = ( s ) => ( s.theme ? sprintf( /* translators: %s: colour name */ __( '%s (Theme)', 'wee-builder' ), s.name ) : s.name );
	const linked = text ? swatches.find( ( s ) => s.value === text ) : null;
	const linkedHint = ! text && placeholder ? swatches.find( ( s ) => s.value === placeholder ) : null;
	const parsed = parseColor( shown );
	const [ open, setOpen ] = useState( false );
	const [ format, setFormat ] = useState( null );
	const [ pos, setPos ] = useState( { left: 8, top: 8 } );
	const wrap = useRef( null );
	const btn = useRef( null );
	const pop = useRef( null );
	const fmt = format || detectFormat( text );

	useLayoutEffect( () => {
		if ( ! open || ! wrap.current ) {
			return;
		}
		const r = wrap.current.getBoundingClientRect();
		const w = Math.min( WIDTH, window.innerWidth - 16 );
		const h = pop.current ? pop.current.offsetHeight || 330 : 330;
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
		const doc = wrap.current.ownerDocument;
		doc.addEventListener( 'pointerdown', away, true );
		doc.addEventListener( 'scroll', scrolled, true );
		window.addEventListener( 'resize', scrolled );
		return () => {
			doc.removeEventListener( 'pointerdown', away, true );
			doc.removeEventListener( 'scroll', scrolled, true );
			window.removeEventListener( 'resize', scrolled );
		};
	}, [ open ] );

	const base = parsed || { r: 255, g: 255, b: 255, a: 1 };
	const fill = parsed ? formatColor( parsed, 'rgb' ) : shown || '';
	const close = () => {
		setOpen( false );
		if ( btn.current ) {
			btn.current.focus();
		}
	};

	return (
		<FieldWrap className="wee-field--row" id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<span className="wee-color" ref={ wrap }>
				<button
					ref={ btn }
					type="button"
					className="wee-color__swatch"
					aria-label={ field.label + ' ' + __( 'swatch', 'wee-builder' ) }
					aria-haspopup="dialog"
					aria-expanded={ open ? 'true' : 'false' }
					onClick={ () => setOpen( ( o ) => ! o ) }
				>
					{ fill ? <span className="wee-color__fill" style={ { backgroundColor: fill } } /> : null }
				</button>
				<input
					id={ id }
					type="text"
					spellCheck="false"
					className={ 'wee-input' + ( linked ? ' is-token' : '' ) }
					placeholder={ linkedHint ? tokenName( linkedHint ) : placeholder || '' }
					value={ linked ? tokenName( linked ) : text }
					readOnly={ !! linked }
					title={ linked ? text : undefined }
					onKeyDown={ ( e ) => {
						if ( linked && ( e.key === 'Backspace' || e.key === 'Delete' ) ) {
							e.preventDefault();
							onChange( '' );
						}
					} }
					onChange={ ( e ) => onChange( e.target.value ) }
				/>
				{ open ? (
					<div
						ref={ pop }
						className="wee-cp-pop"
						role="dialog"
						aria-label={ field.label + ' ' + __( 'picker', 'wee-builder' ) }
						tabIndex={ -1 }
						style={ { left: pos.left, top: pos.top } }
						onKeyDown={ ( e ) => {
							if ( e.key === 'Escape' ) {
								e.stopPropagation();
								close();
							}
						} }
					>
						<ColorPicker
							color={ base }
							format={ fmt }
							onFormat={ ( f ) => {
								setFormat( f );
								if ( text ) {
									onChange( formatColor( base, f ) );
								}
							} }
							onChange={ ( c ) => onChange( formatColor( c, fmt ) ) }
						>
							{ swatches.length ? (
								<div className="wee-cp__global">
									<GlobalSwatches value={ text } onChange={ onChange } swatches={ swatches } />
								</div>
							) : null }
						</ColorPicker>
					</div>
				) : null }
			</span>
		</FieldWrap>
	);
}

export default ColorField;
