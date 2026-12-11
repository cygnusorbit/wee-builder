/**
 * The colour picker body (Elementor v4 layout): a saturation/brightness area,
 * a hue bar, an opacity bar over a checkerboard, then a format select
 * (HEX / RGB / HSL), the value and the opacity in percent. Pointer drag and
 * arrow keys (Shift = 10 steps) work on all three bars. `children` is shown
 * below (the global colour swatches).
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import { Dropdown } from './Dropdown';
import { parseColor, formatColor, rgbToHsv, hsvToRgb, alphaPercent, COLOR_FORMATS } from '../../style/color';

const clamp = ( n, lo, hi ) => Math.min( hi, Math.max( lo, n ) );
const FORMAT_LABEL = { hex: 'HEX', rgb: 'RGB', hsl: 'HSL' };
const KEYS = { ArrowLeft: [ -1, 0 ], ArrowRight: [ 1, 0 ], ArrowUp: [ 0, 1 ], ArrowDown: [ 0, -1 ] };

function Track( { className, label, now, max = 100, onPos, onStep, style, children } ) {
	const ref = useRef( null );
	const down = useRef( false );
	const at = ( e ) => {
		const r = ref.current.getBoundingClientRect();
		onPos( clamp( ( e.clientX - r.left ) / ( r.width || 1 ), 0, 1 ), clamp( ( e.clientY - r.top ) / ( r.height || 1 ), 0, 1 ) );
	};
	const stop = () => {
		down.current = false;
	};
	return (
		<div
			ref={ ref }
			className={ className }
			role="slider"
			tabIndex={ 0 }
			aria-label={ label }
			aria-valuemin={ 0 }
			aria-valuemax={ max }
			aria-valuenow={ Math.round( now ) }
			style={ style }
			onPointerDown={ ( e ) => {
				e.preventDefault();
				down.current = true;
				try {
					ref.current.setPointerCapture( e.pointerId );
				} catch ( err ) {
					// No pointer capture (old engines, tests): moves still arrive while over the bar.
				}
				ref.current.focus();
				at( e );
			} }
			onPointerMove={ ( e ) => down.current && at( e ) }
			onPointerUp={ stop }
			onPointerCancel={ stop }
			onKeyDown={ ( e ) => {
				const k = KEYS[ e.key ];
				if ( k ) {
					e.preventDefault();
					onStep( k[ 0 ] * ( e.shiftKey ? 10 : 1 ), k[ 1 ] * ( e.shiftKey ? 10 : 1 ) );
				}
			} }
		>
			{ children }
		</div>
	);
}

/**
 * @param {Object}   props
 * @param {Object}   props.color    {r,g,b,a} shown by the picker.
 * @param {string}   props.format   hex | rgb | hsl.
 * @param {Function} props.onFormat Called with the new format.
 * @param {Function} props.onChange Called with {r,g,b,a}.
 */
export function ColorPicker( { color, format, onFormat, onChange, children } ) {
	const [ hsv, setHsv ] = useState( () => ( { ...rgbToHsv( color ), a: color.a } ) );
	const [ typed, setTyped ] = useState( null );

	// Follow an outside change (the text box, a swatch) but keep the hue when the colour has none.
	useEffect( () => {
		const own = hsvToRgb( hsv.h, hsv.s, hsv.v );
		if ( own.r !== color.r || own.g !== color.g || own.b !== color.b ) {
			const next = rgbToHsv( color );
			setHsv( ( p ) => ( { h: next.s === 0 || next.v === 0 ? p.h : next.h, s: next.s, v: next.v, a: color.a } ) );
		} else if ( hsv.a !== color.a ) {
			setHsv( ( p ) => ( { ...p, a: color.a } ) );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ color.r, color.g, color.b, color.a ] );

	const rgb = hsvToRgb( hsv.h, hsv.s, hsv.v );
	const solid = 'rgb(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ')';
	const emit = ( n ) => {
		setHsv( n );
		onChange( { ...hsvToRgb( n.h, n.s, n.v ), a: n.a } );
	};
	const commitText = () => {
		const raw = typed === null ? '' : typed.trim();
		setTyped( null );
		const c = parseColor( raw ) || parseColor( '#' + raw );
		if ( c ) {
			const next = rgbToHsv( c );
			emit( { h: next.s === 0 || next.v === 0 ? hsv.h : next.h, s: next.s, v: next.v, a: c.a !== 1 ? c.a : hsv.a } );
		}
	};

	return (
		<div className="wee-cp">
			<Track
				className="wee-cp__area"
				label={ __( 'Color area', 'wee-builder' ) }
				now={ hsv.s }
				style={ { backgroundColor: 'hsl(' + hsv.h + ', 100%, 50%)' } }
				onPos={ ( x, y ) => emit( { ...hsv, s: x * 100, v: ( 1 - y ) * 100 } ) }
				onStep={ ( dx, dy ) => emit( { ...hsv, s: clamp( hsv.s + dx, 0, 100 ), v: clamp( hsv.v + dy, 0, 100 ) } ) }
			>
				<span className="wee-cp__thumb" style={ { left: hsv.s + '%', top: 100 - hsv.v + '%', background: solid } } />
			</Track>
			<Track
				className="wee-cp__hue"
				label={ __( 'Hue', 'wee-builder' ) }
				now={ hsv.h }
				max={ 360 }
				onPos={ ( x ) => emit( { ...hsv, h: x * 360 } ) }
				onStep={ ( dx ) => emit( { ...hsv, h: clamp( hsv.h + dx, 0, 360 ) } ) }
			>
				<span className="wee-cp__thumb wee-cp__thumb--bar" style={ { left: ( hsv.h / 360 ) * 100 + '%', background: 'hsl(' + hsv.h + ', 100%, 50%)' } } />
			</Track>
			<Track
				className="wee-cp__alpha"
				label={ __( 'Opacity', 'wee-builder' ) }
				now={ alphaPercent( hsv.a ) }
				onPos={ ( x ) => emit( { ...hsv, a: Math.round( x * 100 ) / 100 } ) }
				onStep={ ( dx ) => emit( { ...hsv, a: clamp( Math.round( hsv.a * 100 + dx ) / 100, 0, 1 ) } ) }
			>
				<span className="wee-cp__alpha-fill" style={ { background: 'linear-gradient(to right, rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0), ' + solid + ')' } } />
				<span className="wee-cp__thumb wee-cp__thumb--bar" style={ { left: hsv.a * 100 + '%', background: solid } } />
			</Track>
			<div className="wee-cp__row">
				<Dropdown
					className="wee-cp__format"
					ariaLabel={ __( 'Color format', 'wee-builder' ) }
					value={ format }
					onChange={ onFormat }
					options={ COLOR_FORMATS.map( ( f ) => ( { value: f, label: FORMAT_LABEL[ f ] } ) ) }
				/>
				<input
					className="wee-input wee-cp__value"
					type="text"
					spellCheck="false"
					aria-label={ __( 'Color value', 'wee-builder' ) }
					value={ typed === null ? formatColor( rgb, format, true ) : typed }
					onChange={ ( e ) => setTyped( e.target.value ) }
					onBlur={ () => typed !== null && commitText() }
					onKeyDown={ ( e ) => {
						if ( e.key === 'Enter' ) {
							e.preventDefault();
							commitText();
						}
					} }
				/>
				<span className="wee-cp__percent">
					<input
						className="wee-input"
						type="number"
						min="0"
						max="100"
						step="1"
						inputMode="numeric"
						aria-label={ __( 'Opacity in percent', 'wee-builder' ) }
						value={ alphaPercent( hsv.a ) }
						onChange={ ( e ) => {
							const n = parseInt( e.target.value, 10 );
							if ( ! Number.isNaN( n ) ) {
								emit( { ...hsv, a: clamp( n, 0, 100 ) / 100 } );
							}
						} }
					/>
					<span aria-hidden="true">%</span>
				</span>
			</div>
			{ children || null }
		</div>
	);
}

export default ColorPicker;
