/**
 * Background "Overlay" (Elementor v4): "Overlay • +" header, a list of overlays
 * (thumbnail, name, duplicate / hide / remove) and one popover with
 * Image | Gradient | Color tabs. "+" adds an (empty image) overlay at once and
 * opens it; choosing another tab turns the overlay into that kind. The value is
 * the comma list in `backgroundImage` (see style/overlays.js); hidden overlays
 * live in advanced.layersOff. Per-image Position / Repeat / Size / Attachment
 * write the element's background* properties (a single value applies to every
 * layer, which is how CSS treats a shorter list).
 */
import { overlayIcon } from './overlayIcons';
import { __ } from '@wordpress/i18n';
import { useId, useRef, useState, useEffect, useLayoutEffect } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { ColorField } from './ColorField';
import { Dropdown } from './Dropdown';
import { mediaLibrary } from './ImageField';
import { uiIcon } from '../../icons/ui-icons';
import { splitLength, joinLength } from './units';
import { parseColor } from '../../style/color';
import {
	isSafeUrl,
	splitOverlays,
	imageLayer,
	colorLayer,
	gradientLayer,
	parseOverlay,
	overlayName,
	mergeOverlays,
	splitOverlayItems,
} from '../../style/overlays';

const TABS = [
	[ 'image', __( 'Image', 'wee-builder' ) ],
	[ 'gradient', __( 'Gradient', 'wee-builder' ) ],
	[ 'color', __( 'Color', 'wee-builder' ) ],
];
const DEFAULT_GRADIENT = { type: 'linear', angle: 180, start: 'rgb(0,0,0)', end: 'rgb(255,255,255)', startPos: 0, endPos: 100 };
const DEFAULT_COLOR = '#00000033';
const validColor = ( v ) => !! parseColor( v ) || /^var\(--[\w-]+\)$/.test( v ) || v === 'transparent';
const clamp = ( n, lo, hi ) => Math.min( hi, Math.max( lo, n ) );

const POSITIONS = [ 'center center', 'center left', 'center right', 'top center', 'top left', 'top right', 'bottom center', 'bottom left', 'bottom right' ];
const POSITION_OPTIONS = [
	{ value: '', label: '' },
	...POSITIONS.map( ( v ) => ( { value: v, label: v.replace( /\b\w/g, ( c ) => c.toUpperCase() ) } ) ),
	{ value: 'custom', label: 'Custom' },
];
const POS_UNITS = [ 'px', 'em', 'rem', '%', 'vw' ];

/** One axis of a custom background position: X/Y badge, number and unit. */
function PosAxis( { axis, value, onChange } ) {
	const parts = splitLength( value, POS_UNITS );
	return (
		<span className="wee-overlay__axis">
			<span className="wee-overlay__axis-tag" aria-hidden="true">
				{ axis }
			</span>
			<input
				className="wee-input"
				type="number"
				step="any"
				aria-label={ axis }
				value={ parts.number }
				onChange={ ( e ) => onChange( joinLength( e.target.value, parts.unit ) ) }
			/>
			<Dropdown
				className="wee-dimension__unit"
				ariaLabel={ axis + ' ' + __( 'unit', 'wee-builder' ) }
				value={ parts.unit }
				onChange={ ( u ) => onChange( joinLength( parts.number, u ) ) }
				options={ POS_UNITS.map( ( u ) => ( { value: u, label: u } ) ) }
			/>
		</span>
	);
}

const glyph = ( body ) => (
	<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
		{ body }
	</svg>
);
const dots = ( pts ) => pts.map( ( [ x, y ] ) => <circle key={ x + ':' + y } cx={ x } cy={ y } r="1" fill="currentColor" stroke="none" /> );
const GRID = [ 3, 8, 13 ];
const GRIP = 'M7.25 5a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0ZM13.25 5a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0ZM7.25 12a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0ZM13.25 12a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0ZM7.25 19a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0ZM13.25 19a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0Z';

const ICONS = {
	repeat: overlayIcon( 'repeat' ),
	'repeat-x': overlayIcon( 'repeat-x' ),
	'repeat-y': overlayIcon( 'repeat-y' ),
	'no-repeat': overlayIcon( 'no-repeat' ),
	auto: overlayIcon( 'auto' ),
	cover: overlayIcon( 'cover' ),
	contain: overlayIcon( 'contain' ),
	custom: overlayIcon( 'custom' ),
	fixed: overlayIcon( 'fixed' ),
	scroll: overlayIcon( 'scroll' ),
	flip: glyph( <path d="M2 5h11l-3-3M14 11H3l3 3" /> ),
	upload: overlayIcon( 'upload' ),
	copy: overlayIcon( 'copy' ),
};

/** A ColorField that only commits colours that parse, so typing "#" never writes junk. */
function DraftColor( { label, value, onCommit } ) {
	const [ draft, setDraft ] = useState( value || '' );
	useEffect( () => {
		setDraft( value || '' );
	}, [ value ] );
	return (
		<ColorField
			field={ { key: label, label } }
			value={ draft }
			onChange={ ( v ) => {
				setDraft( v );
				if ( validColor( v.trim() ) ) {
					onCommit( v.trim() );
				}
			} }
		/>
	);
}

function NumberAdorn( { id, value, suffix, min, max, onChange, label } ) {
	return (
		<span className="wee-overlay__adorn">
			<input
				id={ id }
				className="wee-input"
				type="number"
				aria-label={ label }
				min={ min }
				max={ max }
				value={ value }
				onChange={ ( e ) => {
					const n = parseFloat( e.target.value );
					if ( Number.isFinite( n ) ) {
						onChange( n );
					}
				} }
			/>
			<span className="wee-overlay__suffix" aria-hidden="true">
				{ suffix }
			</span>
		</span>
	);
}

function ImageTab( { layer, onCommit, own, onPatch } ) {
	const o = layer ? parseOverlay( layer ) : null;
	const url = o && o.kind === 'image' ? o.url : '';
	const [ draft, setDraft ] = useState( url );
	const [ typing, setTyping ] = useState( false );
	const [ sizes, setSizes ] = useState( null );
	const [ customSize, setCustomSize ] = useState( false );
	const [ customPos, setCustomPos ] = useState( false );
	const media = mediaLibrary();
	useEffect( () => {
		setDraft( url );
	}, [ url ] );
	const bad = draft !== '' && ! isSafeUrl( draft );
	const pick = ( upload ) => {
		const frame = media( { title: __( 'Image', 'wee-builder' ), multiple: false, library: { type: 'image' } } );
		frame.on( 'select', () => {
			const a = frame.state().get( 'selection' ).first().toJSON();
			const u = String( a.url || '' );
			if ( isSafeUrl( u ) ) {
				const list = {};
				Object.keys( a.sizes || {} ).forEach( ( k ) => {
					if ( a.sizes[ k ] && isSafeUrl( a.sizes[ k ].url ) ) {
						list[ k ] = a.sizes[ k ];
					}
				} );
				setSizes( list );
				onCommit( imageLayer( u ) );
			}
		} );
		if ( upload ) {
			frame.on( 'open', () => frame.content && frame.content.mode && frame.content.mode( 'upload' ) );
		}
		frame.open();
	};
	const sizeKey = sizes ? Object.keys( sizes ).find( ( k ) => sizes[ k ].url === url ) || '' : 'large';
	const sizeOptions = sizes
		? Object.keys( sizes ).map( ( k ) => ( {
				value: k,
				label: k.charAt( 0 ).toUpperCase() + k.slice( 1 ) + ' ' + sizes[ k ].width + ' x ' + sizes[ k ].height,
		  } ) )
		: [
				{ value: 'thumbnail', label: __( 'Thumbnail - 150 x 150', 'wee-builder' ) },
				{ value: 'medium', label: __( 'Medium - 300 x 300', 'wee-builder' ) },
				{ value: 'large', label: __( 'Large 1024 x 1024', 'wee-builder' ) },
				{ value: '', label: __( 'Full', 'wee-builder' ) },
		  ];
	const patch = onPatch || ( () => {} );
	const get = ( k ) => ( own && typeof own[ k ] === 'string' ? own[ k ] : '' );
	const size = get( 'backgroundSize' );
	const sizeIsPreset = [ '', 'auto', 'cover', 'contain' ].includes( size );
	const pos = get( 'backgroundPosition' );
	const posIsPreset = POSITIONS.includes( pos ) || pos === '';
	const posIsCustom = customPos || ! posIsPreset;
	const posTokens = posIsPreset ? [] : pos.trim().split( /\s+/ );
	const setAxes = ( x, y ) => patch( 'backgroundPosition', x === '' && y === '' ? '' : y === '' ? x : ( x === '' ? 'center' : x ) + ' ' + y );
	const row = ( label, id, control ) => (
		<div className="wee-overlay__row2">
			<label className="wee-overlay__lab" htmlFor={ id }>
				{ label }
			</label>
			<div className="wee-overlay__ctl">{ control }</div>
		</div>
	);
	const seg = ( label, value, options, onChange ) => (
		<div className="wee-overlay__row2">
			<span className="wee-overlay__lab">{ label }</span>
			<div className="wee-overlay__ctl">
				<div className="wee-choose" role="group" aria-label={ label }>
					{ options.map( ( [ v, name ] ) => (
						<button
							key={ v }
							type="button"
							className={ 'wee-choose__btn' + ( value === v ? ' is-active' : '' ) }
							aria-pressed={ value === v ? 'true' : 'false' }
							aria-label={ name }
							title={ name }
							onClick={ () => onChange( value === v ? '' : v ) }
						>
							{ ICONS[ v ] }
						</button>
					) ) }
				</div>
			</div>
		</div>
	);
	return (
		<div className="wee-overlay__pane wee-overlay__pane--image">
			<div className="wee-overlay__imglabel">
				<span className="wee-overlay__lab">{ __( 'Image', 'wee-builder' ) }</span>
				{ url ? <span className="wee-value-dot is-set"><span className="wee-value-dot__dot" /></span> : null }
			</div>
			<div className="wee-overlay__imgbox">
				<div className="wee-overlay__preview" style={ url && isSafeUrl( url ) ? { backgroundImage: imageLayer( url ) } : undefined } />
				<div className="wee-overlay__hover">
					{ media ? (
						<div className="wee-overlay__imgbtns">
							<button type="button" className="wee-overlay__imgbtn" onClick={ () => pick( false ) }>
								{ __( 'Select', 'wee-builder' ) }
							</button>
							<button type="button" className="wee-overlay__imgbtn wee-overlay__imgbtn--icon" aria-label={ __( 'Upload', 'wee-builder' ) } title={ __( 'Upload', 'wee-builder' ) } onClick={ () => pick( true ) }>
								{ ICONS.upload }
							</button>
						</div>
					) : null }
					<button type="button" className="wee-overlay__urlbtn" aria-expanded={ typing ? 'true' : 'false' } onClick={ () => setTyping( ( t ) => ! t ) }>
						{ __( 'Insert URL', 'wee-builder' ) }
					</button>
				</div>
			</div>
			{ typing || bad || ( draft && ! media ) ? (
				<div className="wee-overlay__url">
					<input
						id="wee-overlay-url"
						className="wee-input"
						type="text"
						spellCheck="false"
						aria-label={ __( 'Image URL', 'wee-builder' ) }
						placeholder="https://"
						aria-invalid={ bad ? 'true' : 'false' }
						value={ draft }
						onChange={ ( e ) => {
							const v = e.target.value.trim();
							setDraft( v );
							if ( v === '' ) {
								onCommit( imageLayer( '' ) );
							} else if ( isSafeUrl( v ) ) {
								onCommit( imageLayer( v ) );
							}
						} }
					/>
					{ bad ? <p className="wee-field__help">{ __( 'Use an http(s) or site-relative URL without spaces, quotes or brackets.', 'wee-builder' ) }</p> : null }
				</div>
			) : null }
			{ row(
				__( 'Resolution', 'wee-builder' ),
				'wee-overlay-res',
				<Dropdown id="wee-overlay-res" value={ sizeKey } options={ sizeOptions } onChange={ ( k ) => sizes && sizes[ k ] && onCommit( imageLayer( sizes[ k ].url ) ) } />
			) }
			{ row( __( 'Position', 'wee-builder' ), 'wee-overlay-pos', <Dropdown
					id="wee-overlay-pos"
					blank=""
					value={ posIsCustom ? 'custom' : pos }
					options={ POSITION_OPTIONS }
					onChange={ ( v ) => {
						setCustomPos( v === 'custom' );
						patch( 'backgroundPosition', v === 'custom' ? ( posIsPreset ? '' : pos ) : v );
					} }
				/> ) }
			{ posIsCustom ? (
				<div className="wee-overlay__xy">
					<PosAxis axis="X" value={ posTokens[ 0 ] || '' } onChange={ ( x ) => setAxes( x, posTokens[ 1 ] || '' ) } />
					<PosAxis axis="Y" value={ posTokens[ 1 ] || '' } onChange={ ( y ) => setAxes( posTokens[ 0 ] || '', y ) } />
				</div>
			) : null }
			{ seg(
				__( 'Repeat', 'wee-builder' ),
				get( 'backgroundRepeat' ),
				[ [ 'repeat', __( 'Repeat', 'wee-builder' ) ], [ 'repeat-x', __( 'Repeat-x', 'wee-builder' ) ], [ 'repeat-y', __( 'Repeat-y', 'wee-builder' ) ], [ 'no-repeat', __( 'No-repeat', 'wee-builder' ) ] ],
				( v ) => patch( 'backgroundRepeat', v )
			) }
			{ seg(
				__( 'Size', 'wee-builder' ),
				customSize || ! sizeIsPreset ? 'custom' : size,
				[ [ 'auto', __( 'Auto', 'wee-builder' ) ], [ 'cover', __( 'Cover', 'wee-builder' ) ], [ 'contain', __( 'Contain', 'wee-builder' ) ], [ 'custom', __( 'Custom', 'wee-builder' ) ] ],
				( v ) => {
					setCustomSize( v === 'custom' );
					patch( 'backgroundSize', v === 'custom' ? size : v );
				}
			) }
			{ customSize || ! sizeIsPreset ? (
				<div className="wee-overlay__url">
					<input className="wee-input" type="text" spellCheck="false" aria-label={ __( 'Custom size', 'wee-builder' ) } placeholder="50% auto" value={ sizeIsPreset ? '' : size } onChange={ ( e ) => patch( 'backgroundSize', e.target.value.trim() ) } />
				</div>
			) : null }
			{ seg( __( 'Attachment', 'wee-builder' ), get( 'backgroundAttachment' ), [ [ 'fixed', __( 'Fixed', 'wee-builder' ) ], [ 'scroll', __( 'Scroll', 'wee-builder' ) ] ], ( v ) => patch( 'backgroundAttachment', v ) ) }
		</div>
	);
}

/** Rail with two draggable stop pins; arrows nudge the focused pin. */
const CHECKER = 'url("data:image/svg+xml;charset=utf-8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'6\' height=\'6\' fill-opacity=\'.45\'><path d=\'M3 0h3v3H3zM0 3h3v3H0z\'/></svg>")';

function GradientBar( { g, sel, onSelect, onPos } ) {
	const rail = useRef( null );
	const posAt = ( clientX ) => {
		const r = rail.current.getBoundingClientRect();
		return r.width ? Math.round( clamp( ( ( clientX - r.left ) / r.width ) * 100, 0, 100 ) ) : 0;
	};
	const css = gradientLayer( { type: 'linear', angle: 90, start: g.start, end: g.end, startPos: g.startPos, endPos: g.endPos } );
	return (
		<div className="wee-overlay__bar2">
			<div ref={ rail } className="wee-overlay__rail">
				<span className="wee-overlay__rail-fill" style={ { backgroundImage: css } } />
			</div>
			{ [ 0, 1 ].map( ( i ) => {
				const color = i ? g.end : g.start;
				const pos = i ? g.endPos : g.startPos;
				return (
					<button
						key={ i }
						type="button"
						className={ 'wee-overlay__pin' + ( sel === i ? ' is-selected' : '' ) }
						style={ { left: pos + '%', backgroundImage: 'linear-gradient(' + color + ', ' + color + '), ' + CHECKER } }
						aria-label={ i ? __( 'End stop', 'wee-builder' ) : __( 'Start stop', 'wee-builder' ) }
						aria-valuenow={ pos }
						onPointerDown={ ( e ) => {
							onSelect( i );
							if ( e.currentTarget.setPointerCapture ) {
								e.currentTarget.setPointerCapture( e.pointerId );
							}
							e.currentTarget.dataset.drag = '1';
						} }
						onPointerMove={ ( e ) => e.currentTarget.dataset.drag && onPos( i, posAt( e.clientX ) ) }
						onPointerUp={ ( e ) => {
							delete e.currentTarget.dataset.drag;
						} }
						onKeyDown={ ( e ) => {
							const step = e.shiftKey ? 10 : 1;
							if ( e.key === 'ArrowLeft' || e.key === 'ArrowDown' ) {
								e.preventDefault();
								onPos( i, clamp( pos - step, 0, 100 ) );
							} else if ( e.key === 'ArrowRight' || e.key === 'ArrowUp' ) {
								e.preventDefault();
								onPos( i, clamp( pos + step, 0, 100 ) );
							}
						} }
					>
					</button>
				);
			} ) }
		</div>
	);
}

function GradientTab( { layer, onCommit } ) {
	const o = layer ? parseOverlay( layer ) : null;
	const [ sel, setSel ] = useState( 0 );
	if ( o && o.kind === 'raw' ) {
		return (
			<div className="wee-overlay__pane">
				<label className="wee-field__label" htmlFor="wee-overlay-raw">
					{ __( 'CSS', 'wee-builder' ) }
				</label>
				<input id="wee-overlay-raw" className="wee-input" type="text" spellCheck="false" value={ o.css } onChange={ ( e ) => onCommit( e.target.value ) } />
			</div>
		);
	}
	const g = o && o.kind === 'gradient' ? o : DEFAULT_GRADIENT;
	const set = ( patch ) => onCommit( gradientLayer( { type: g.type, angle: g.angle, start: g.start, end: g.end, startPos: g.startPos, endPos: g.endPos, ...patch } ) );
	const setPos = ( i, v ) => set( i ? { endPos: v } : { startPos: v } );
	const setColor = ( i, c ) => set( i ? { end: c } : { start: c } );
	const flip = () => set( { start: g.end, end: g.start, startPos: 100 - g.endPos, endPos: 100 - g.startPos } );
	return (
		<div className="wee-overlay__pane wee-overlay__pane--gradient">
			<GradientBar g={ g } sel={ sel } onSelect={ setSel } onPos={ setPos } />
			<div className="wee-overlay__flip">
				<span className="wee-field__label">{ __( 'Flip', 'wee-builder' ) }</span>
				<button type="button" className="wee-icon-button wee-overlay__flipbtn" aria-label={ __( 'Flip', 'wee-builder' ) } title={ __( 'Flip', 'wee-builder' ) } onClick={ flip }>
					{ ICONS.flip }
				</button>
			</div>
			<hr className="wee-overlay__hr" />
			<div className="wee-overlay__grid">
				<div className="wee-overlay__cell">
					<DraftColor key={ sel } label={ __( 'Color', 'wee-builder' ) } value={ sel ? g.end : g.start } onCommit={ ( c ) => setColor( sel, c ) } />
				</div>
				<div className="wee-overlay__cell">
					<label className="wee-field__label" htmlFor="wee-overlay-stop">
						{ __( 'Stop', 'wee-builder' ) }
					</label>
					<NumberAdorn id="wee-overlay-stop" value={ sel ? g.endPos : g.startPos } suffix="%" min={ 0 } max={ 100 } onChange={ ( n ) => setPos( sel, clamp( n, 0, 100 ) ) } />
				</div>
				<div className="wee-overlay__cell">
					<label className="wee-field__label" htmlFor="wee-overlay-gtype">
						{ __( 'Type', 'wee-builder' ) }
					</label>
					<Dropdown id="wee-overlay-gtype" value={ g.type } onChange={ ( v ) => set( { type: v } ) } options={ [ { value: 'linear', label: __( 'Linear', 'wee-builder' ) }, { value: 'radial', label: __( 'Radial', 'wee-builder' ) } ] } />
				</div>
				{ g.type === 'linear' ? (
					<div className="wee-overlay__cell">
						<label className="wee-field__label" htmlFor="wee-overlay-gangle">
							{ __( 'Angle', 'wee-builder' ) }
						</label>
						<NumberAdorn id="wee-overlay-gangle" value={ g.angle } suffix="DEG" onChange={ ( n ) => set( { angle: n } ) } />
					</div>
				) : null }
			</div>
		</div>
	);
}

function ColorTab( { layer, onCommit } ) {
	const o = layer ? parseOverlay( layer ) : null;
	return (
		<div className="wee-overlay__pane wee-overlay__pane--color">
			<DraftColor label={ __( 'Color', 'wee-builder' ) } value={ o && o.kind === 'color' ? o.color : DEFAULT_COLOR } onCommit={ ( c ) => onCommit( colorLayer( c ) ) } />
		</div>
	);
}

const thumbStyle = ( layer ) => {
	const o = parseOverlay( layer );
	if ( o.kind === 'image' ) {
		return o.url && isSafeUrl( o.url ) ? { backgroundImage: imageLayer( o.url ) } : undefined;
	}
	return o.kind === 'raw' ? undefined : { backgroundImage: o.css };
};

const tabOf = ( layer ) => {
	const kind = parseOverlay( layer ).kind;
	return kind === 'color' ? 'color' : kind === 'gradient' || kind === 'raw' ? 'gradient' : 'image';
};

export function OverlayField( { field, value, onChange, indicator, hidden, own, onPatch } ) {
	const id = useId();
	const items = mergeOverlays( splitOverlays( typeof value === 'string' ? value : '' ), hidden );
	const [ edit, setEdit ] = useState( null ); // { index, tab }
	const [ pos, setPos ] = useState( { left: 8, top: 8, width: 268 } );
	const wrap = useRef( null );
	const listRef = useRef( null );
	const pop = useRef( null );

	useLayoutEffect( () => {
		if ( ! edit || ! wrap.current ) {
			return;
		}
		const rowEl = listRef.current && listRef.current.children[ edit.index ];
		const anchor = ( rowEl || listRef.current || wrap.current ).getBoundingClientRect();
		const panel = wrap.current.closest( '.wee-panel' ) || wrap.current.closest( '.wee-settings' );
		const pr = panel ? panel.getBoundingClientRect() : null;
		const width = Math.min( pr ? Math.round( pr.width ) - 32 : 268, window.innerWidth - 16 );
		const left = pr ? pr.left + 16 : Math.max( 8, anchor.right - width );
		const h = pop.current ? pop.current.offsetHeight || 260 : 260;
		let top = anchor.bottom + 4;
		// Like Elementor's popover: slide up to stay on screen (it may cover the row) instead of flipping.
		top = Math.max( 8, Math.min( top, window.innerHeight - h - 12 ) );
		setPos( { left, top, width } );
	}, [ edit === null, items.length, edit && edit.tab ] );

	useEffect( () => {
		if ( ! edit ) {
			return undefined;
		}
		if ( pop.current ) {
			pop.current.focus();
		}
		const doc = wrap.current.ownerDocument;
		const away = ( e ) => {
			const t = e.target;
			const inField = ( wrap.current && wrap.current.contains( t ) ) || ( listRef.current && listRef.current.contains( t ) );
			if ( pop.current && ! pop.current.contains( t ) && ! inField ) {
				setEdit( null );
			}
		};
		const scrolled = ( e ) => {
			if ( ! pop.current || ! pop.current.contains( e.target ) ) {
				setEdit( null );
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
	}, [ edit === null ] );

	const emit = ( next ) => {
		const r = splitOverlayItems( next );
		onChange( r.value, r.hidden );
	};
	const setLayer = ( index, layer ) => emit( items.map( ( x, j ) => ( j === index ? { ...x, layer } : x ) ) );
	const add = () => {
		emit( [ ...items, { layer: imageLayer( '' ), off: false } ] );
		setEdit( { index: items.length, tab: 'image' } );
	};
	const remove = ( i ) => {
		setEdit( null );
		emit( items.filter( ( _, n ) => n !== i ) );
	};
	const duplicate = ( i ) => {
		const next = items.slice();
		next.splice( i + 1, 0, { ...items[ i ] } );
		emit( next );
	};
	const move = ( from, to ) => {
		if ( from === to || from < 0 || to < 0 || from >= items.length || to >= items.length ) {
			return;
		}
		const next = items.slice();
		next.splice( to, 0, next.splice( from, 1 )[ 0 ] );
		setEdit( null );
		emit( next );
	};
	const toggle = ( i ) => emit( items.map( ( x, j ) => ( j === i ? { ...x, off: ! x.off } : x ) ) );
	const open = ( index ) => setEdit( { index, tab: tabOf( items[ index ].layer ) } );
	const close = () => setEdit( null );
	const current = edit && items[ edit.index ] ? items[ edit.index ].layer : '';
	const tabTo = ( key ) => {
		if ( key !== edit.tab ) {
			const kind = tabOf( current );
			if ( key === 'gradient' && kind !== 'gradient' ) {
				setLayer( edit.index, gradientLayer( DEFAULT_GRADIENT ) );
			} else if ( key === 'color' && kind !== 'color' ) {
				setLayer( edit.index, colorLayer( DEFAULT_COLOR ) );
			} else if ( key === 'image' && kind !== 'image' ) {
				setLayer( edit.index, imageLayer( '' ) );
			}
		}
		setEdit( { ...edit, tab: key } );
	};
	const Pane = edit ? { image: ImageTab, gradient: GradientTab, color: ColorTab }[ edit.tab ] : null;

	return (
		<>
			<FieldWrap className="wee-field--row wee-overlay__head" id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
				<span className="wee-overlay__bar" ref={ wrap }>
					<button
						id={ id }
						type="button"
						className="wee-overlay__add"
						aria-label={ __( 'Add overlay', 'wee-builder' ) }
						aria-haspopup="dialog"
						aria-expanded={ edit ? 'true' : 'false' }
						onClick={ add }
					>
						{ uiIcon( 'plus' ) }
					</button>
				</span>
			</FieldWrap>
			{ items.length ? (
				<ul className="wee-overlay__list" ref={ listRef }>
					{ items.map( ( { layer, off }, i ) => (
						// eslint-disable-next-line react/no-array-index-key -- overlays have no ids.
						<li
							key={ i }
							className={ 'wee-overlay__row' + ( edit && edit.index === i ? ' is-active' : '' ) + ( off ? ' is-off' : '' ) }
							onDragOver={ ( e ) => e.preventDefault() }
							onDrop={ ( e ) => {
								e.preventDefault();
								move( parseInt( e.dataTransfer.getData( 'text/plain' ), 10 ), i );
							} }
						>
							<span
								className="wee-overlay__drag"
								role="button"
								tabIndex={ 0 }
								draggable="true"
								aria-label={ __( 'Drag item', 'wee-builder' ) }
								onDragStart={ ( e ) => {
									e.dataTransfer.effectAllowed = 'move';
									e.dataTransfer.setData( 'text/plain', String( i ) );
								} }
								onKeyDown={ ( e ) => {
									if ( e.key === 'ArrowUp' || e.key === 'ArrowDown' ) {
										e.preventDefault();
										move( i, i + ( e.key === 'ArrowUp' ? -1 : 1 ) );
									}
								} }
							>
								<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
									<path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d={ GRIP } />
								</svg>
							</span>
							<button type="button" className="wee-overlay__item" aria-haspopup="dialog" onClick={ () => ( edit && edit.index === i ? close() : open( i ) ) }>
								<span className="wee-overlay__thumb" style={ thumbStyle( layer ) } />
								<span className="wee-overlay__name">{ overlayName( layer ) }</span>
							</button>
							<span className="wee-overlay__actions">
								<button type="button" className="wee-overlay__act wee-overlay__dup" aria-label={ __( 'Duplicate', 'wee-builder' ) } title={ __( 'Duplicate', 'wee-builder' ) } onClick={ () => duplicate( i ) }>
									{ ICONS.copy }
								</button>
								<button
									type="button"
									className={ 'wee-overlay__act wee-overlay__eye' + ( off ? ' is-off' : '' ) }
									aria-pressed={ off ? 'true' : 'false' }
									aria-label={ off ? __( 'Show', 'wee-builder' ) : __( 'Hide', 'wee-builder' ) }
									title={ off ? __( 'Show', 'wee-builder' ) : __( 'Hide', 'wee-builder' ) }
									onClick={ () => toggle( i ) }
								>
									{ off ? uiIcon( 'eyeOff' ) : overlayIcon( 'eye' ) }
								</button>
								<button type="button" className="wee-overlay__act wee-overlay__remove" aria-label={ __( 'Remove', 'wee-builder' ) } title={ __( 'Remove', 'wee-builder' ) } onClick={ () => remove( i ) }>
									{ overlayIcon( 'remove' ) }
								</button>
							</span>
						</li>
					) ) }
				</ul>
			) : null }
			{ edit && items[ edit.index ] ? (
				<div
					ref={ pop }
					className="wee-cp-pop wee-overlay__pop"
					role="dialog"
					aria-label={ __( 'Overlay', 'wee-builder' ) }
					tabIndex={ -1 }
					style={ { left: pos.left, top: pos.top, width: pos.width } }
					onKeyDown={ ( e ) => {
						if ( e.key === 'Escape' ) {
							e.stopPropagation();
							close();
						}
					} }
				>
					<div className="wee-overlay__tabs" role="tablist">
						{ TABS.map( ( [ key, label ] ) => (
							<button
								key={ key }
								type="button"
								role="tab"
								className={ 'wee-overlay__tab' + ( edit.tab === key ? ' is-active' : '' ) }
								aria-selected={ edit.tab === key ? 'true' : 'false' }
								onClick={ () => tabTo( key ) }
							>
								{ label }
							</button>
						) ) }
					</div>
					<Pane key={ edit.tab + ':' + edit.index } layer={ current } onCommit={ ( l ) => setLayer( edit.index, l ) } own={ own } onPatch={ onPatch } />
				</div>
			) : null }
		</>
	);
}

export default OverlayField;
