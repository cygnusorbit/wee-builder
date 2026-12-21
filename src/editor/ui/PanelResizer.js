/**
 * Panel edge controls (patch 311): a drag/keyboard resize handle plus a
 * chevron tab that hides or shows the whole left panel, like Elementor.
 *
 * The width lives in the CSS variable `--wee-panel-w` on `.wee-editor`; it is
 * set directly on that element so dragging never re-renders the editor.
 */
import { __ } from '@wordpress/i18n';
import { useCallback, useLayoutEffect, useRef, useState } from '@wordpress/element';

export const PANEL_DEFAULT = 300;
export const PANEL_MIN = 260;
export const PANEL_MAX = 600;
const CANVAS_MIN = 320;
const STORE_KEY = 'wee-builder-panel-width';
const STEP = 16;

export function maxWidth( viewport ) {
	const vw = typeof viewport === 'number' ? viewport : ( typeof window !== 'undefined' ? window.innerWidth : 1280 );
	return Math.max( PANEL_DEFAULT, Math.min( PANEL_MAX, vw - CANVAS_MIN ) );
}

export function clampWidth( value, viewport ) {
	const n = Math.round( Number( value ) );
	if ( ! Number.isFinite( n ) ) {
		return PANEL_DEFAULT;
	}
	return Math.min( maxWidth( viewport ), Math.max( PANEL_MIN, n ) );
}

function readStored() {
	try {
		const raw = window.localStorage.getItem( STORE_KEY );
		return raw === null ? PANEL_DEFAULT : clampWidth( raw );
	} catch ( e ) {
		return PANEL_DEFAULT;
	}
}

function writeStored( width ) {
	try {
		window.localStorage.setItem( STORE_KEY, String( width ) );
	} catch ( e ) {
		// Private mode / blocked storage: the width just is not remembered.
	}
}

export function PanelResizer( { collapsed, onToggle } ) {
	const edge = useRef( null );
	const widthRef = useRef( PANEL_DEFAULT );
	const [ width, setWidthState ] = useState( PANEL_DEFAULT );

	const editorEl = () => ( edge.current ? edge.current.closest( '.wee-editor' ) : null );

	const applyWidth = useCallback( ( next ) => {
		const w = clampWidth( next );
		widthRef.current = w;
		setWidthState( w );
		const el = editorEl();
		if ( el ) {
			el.style.setProperty( '--wee-panel-w', w + 'px' );
		}
		return w;
	}, [] );

	useLayoutEffect( () => {
		applyWidth( readStored() );
	}, [ applyWidth ] );

	const onPointerDown = ( event ) => {
		if ( collapsed || ( event.button && event.button !== 0 ) ) {
			return;
		}
		event.preventDefault();
		try {
			event.currentTarget.setPointerCapture( event.pointerId );
		} catch ( e ) {
			// Not supported (jsdom): window-less drag still works on the handle.
		}
		const el = editorEl();
		if ( el ) {
			el.setAttribute( 'data-panel-resizing', '' );
		}
	};

	const onPointerMove = ( event ) => {
		const el = editorEl();
		if ( ! el || ! el.hasAttribute( 'data-panel-resizing' ) ) {
			return;
		}
		applyWidth( event.clientX - el.getBoundingClientRect().left );
	};

	const endDrag = () => {
		const el = editorEl();
		if ( el && el.hasAttribute( 'data-panel-resizing' ) ) {
			el.removeAttribute( 'data-panel-resizing' );
			writeStored( widthRef.current );
		}
	};

	const commit = ( next ) => writeStored( applyWidth( next ) );

	const onKeyDown = ( event ) => {
		if ( event.key === 'ArrowLeft' || event.key === 'ArrowRight' ) {
			event.preventDefault();
			commit( widthRef.current + ( event.key === 'ArrowRight' ? STEP : -STEP ) );
		} else if ( event.key === 'Home' ) {
			event.preventDefault();
			commit( PANEL_DEFAULT );
		} else if ( event.key === 'End' ) {
			event.preventDefault();
			commit( maxWidth() );
		}
	};

	const label = collapsed ? __( 'Show panel', 'wee-builder' ) : __( 'Hide panel', 'wee-builder' );

	return (
		<div className="wee-panel-edge" ref={ edge }>
			<div
				className="wee-panel-resize"
				role="separator"
				aria-orientation="vertical"
				aria-label={ __( 'Resize panel', 'wee-builder' ) }
				aria-valuemin={ PANEL_MIN }
				aria-valuemax={ maxWidth() }
				aria-valuenow={ width }
				tabIndex={ collapsed ? -1 : 0 }
				onPointerDown={ onPointerDown }
				onPointerMove={ onPointerMove }
				onPointerUp={ endDrag }
				onPointerCancel={ endDrag }
				onLostPointerCapture={ endDrag }
				onDoubleClick={ () => commit( PANEL_DEFAULT ) }
				onKeyDown={ onKeyDown }
			/>
			<button
				type="button"
				className="wee-panel-toggle"
				aria-label={ label }
				title={ label }
				aria-expanded={ ! collapsed }
				onClick={ onToggle }
			>
				<svg width="8" height="12" viewBox="0 0 8 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
					<polyline points="6.5 1.5 2 6 6.5 10.5" />
				</svg>
			</button>
		</div>
	);
}

export default PanelResizer;
