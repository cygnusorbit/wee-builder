/**
 * The canvas: the page preview in an iframe (Canvas/CanvasPage.php), sized
 * by the current device. Tree changes are rendered by the server
 * (POST /render, debounced 150 ms) and pushed into the iframe through the
 * CanvasBridge; selection and hover follow the store. Canvas events
 * (clicks, hovers, right clicks, toolbar buttons, inline text edits, drags
 * and column resizes) are handled by canvas/interactions.js. While a drag
 * from the Elements panel is in progress, a transparent shield covers the
 * iframe so the pointer events stay in the editor document (Safari and
 * Firefox do not pass them out of an iframe).
 *
 * When the canvas area is narrower than the device needs (desktop: 1025px),
 * the frame is scaled down to fit (canvas/frameScale.js) instead of
 * scrolling sideways; the interactions convert points across the iframe
 * border with that scale.
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import { useSelect, useDispatch, useConfig, useApi, useStore } from '../store/context';
import { insertPreset, toast } from '../store/actions';
import { createCanvasBridge } from '../canvas/CanvasBridge';
import { createRenderScheduler } from '../canvas/renderScheduler';
import { createCanvasInteractions, editableMap, canvasStrings } from '../canvas/interactions';
import { sanitizeRichText } from '../support/richtext';
import { useDragHub, useDragState } from '../dnd/dragHub';
import { uiIcon } from '../icons/ui-icons';
import { useGlobalStyles } from '../globalStyles/context';
import { canvasFonts } from './fields/FontField';
import { deviceWidth, frameLayout } from '../canvas/frameScale';

/**
 * Size of the canvas area (inside its padding), kept up to date.
 *
 * @param {Object} ref Ref of the canvas element.
 * @return {Object} { width, height } in px (0 before the first measure).
 */
function useAreaSize( ref ) {
	const [ size, setSize ] = useState( { width: 0, height: 0 } );
	useEffect( () => {
		const el = ref.current;
		const view = el && el.ownerDocument ? el.ownerDocument.defaultView : null;
		if ( ! el || ! view ) {
			return undefined;
		}
		const measure = () => {
			const cs = view.getComputedStyle ? view.getComputedStyle( el ) : null;
			const px = ( v ) => parseFloat( v ) || 0;
			const width = el.clientWidth - ( cs ? px( cs.paddingLeft ) + px( cs.paddingRight ) : 0 );
			const height = el.clientHeight - ( cs ? px( cs.paddingTop ) + px( cs.paddingBottom ) : 0 );
			setSize( ( prev ) => ( prev.width === width && prev.height === height ? prev : { width, height } ) );
		};
		measure();
		if ( typeof view.ResizeObserver === 'function' ) {
			const ro = new view.ResizeObserver( measure );
			ro.observe( el );
			return () => ro.disconnect();
		}
		view.addEventListener( 'resize', measure );
		return () => view.removeEventListener( 'resize', measure );
	}, [ ref ] );
	return size;
}

/**
 * Frame width for a device: { width, minWidth } in px or null (= 100%).
 *
 * @param {Object[]} devices Config devices.
 * @param {string}   device  Device key.
 * @return {Object} Inline style.
 */
/**
 * Opens a header or footer's own screen (same site only). wee-patch-1386.
 *
 * @param {Object} win Editor window.
 * @param {string} url Address sent by the canvas.
 */
export function openPart( win, url ) {
	let target;
	try {
		target = new URL( String( url ), win.location.href );
	} catch ( e ) {
		return false;
	}
	if ( target.origin !== win.location.origin || ! target.pathname.endsWith( '.php' ) ) {
		return false;
	}
	win.location.assign( target.href );
	return true;
}

export function frameStyle( devices, device ) {
	const d = devices.find( ( x ) => x.key === device );
	if ( ! d ) {
		return {};
	}
	return d.width ? { width: d.width + 'px' } : { width: '100%', minWidth: ( d.minWidth || 1024 ) + 'px' };
}

export function Canvas( { onCanvasKey, onContextMenu, onLinkRequest, hostWindow, clipboard, bridgeRef } ) {
	const config = useConfig();
	const api = useApi();
	const store = useStore();
	const dispatch = useDispatch();
	const hub = useDragHub();
	const drag = useDragState();
	const tree = useSelect( ( s ) => s.tree );
	const selectedId = useSelect( ( s ) => s.selectedId );
	const selectedIds = useSelect( ( s ) => s.selectedIds );
	const hoverId = useSelect( ( s ) => s.hoverId );
	const device = useSelect( ( s ) => s.device );
	const gs = useGlobalStyles();
	const gsRevision = gs ? gs.state.revision : 0;
	const gsDraft = useRef( null );
	const iframe = useRef( null );
	const area = useRef( null );
	const scaleRef = useRef( 1 );
	const bridge = useRef( null );
	const scheduler = useRef( null );
	const handlers = useRef( {} );
	const [ busy, setBusy ] = useState( true );
	const [ painted, setPainted ] = useState( false );

	handlers.current = { onCanvasKey, onContextMenu, onLinkRequest };

	useEffect( () => {
		const host = hostWindow || window;
		let interactions = null;
		bridge.current = createCanvasBridge( {
			getWindow: () => ( iframe.current ? iframe.current.contentWindow : null ),
			hostWindow: host,
			// wee-patch-1386: the header or footer was clicked; the browser warns first about unsaved changes.
			onEvent: ( data ) => ( data.type === 'part' ? openPart( host, data.url ) : interactions && interactions.onEvent( data ) ),
		} );
		interactions = createCanvasInteractions( {
			store,
			config,
			bridge: bridge.current,
			getFrameRect: () => ( iframe.current ? iframe.current.getBoundingClientRect() : null ),
			getScale: () => scaleRef.current,
			onContextMenu: ( m ) => handlers.current.onContextMenu && handlers.current.onContextMenu( m ),
			onCanvasKey: ( e ) => handlers.current.onCanvasKey && handlers.current.onCanvasKey( e ),
			onLinkRequest: ( r ) => ( handlers.current.onLinkRequest ? handlers.current.onLinkRequest( r ) : bridge.current.applyLink( null ) ),
		} );
		bridge.current.configure( {
			labels: Object.fromEntries( config.elements.map( ( e ) => [ e.type, e.label ] ) ),
			i18n: canvasStrings(),
			editable: editableMap( config.elements ),
			sanitize: ( html ) => sanitizeRichText( html ),
			clipboard,
		} );
		if ( bridgeRef ) {
			bridgeRef.current = bridge.current;
		}
		const offZone = hub ? hub.setZone( interactions.zone ) : () => {};
		scheduler.current = createRenderScheduler( {
			// The draft global styles (Site tab) go along, so token edits show at once.
			render: ( t ) => api.renderDocument( config.postId, t, gsDraft.current ),
			apply: ( { html, css } ) => {
				bridge.current.setContent( html, css );
				setPainted( true );
			},
			onBusy: setBusy,
			onError: () => dispatch( toast( __( 'The preview could not be updated.', 'wee-builder' ), 'error' ) ),
		} );
		return () => {
			offZone();
			scheduler.current.cancel();
			bridge.current.destroy();
			if ( bridgeRef ) {
				bridgeRef.current = null;
			}
		};
	}, [] ); // eslint-disable-line react-hooks/exhaustive-deps

	gsDraft.current = gs ? gs.state.data : null;

	// wee-patch-1311: the text toolbar offers the same families as the Style tab.
	useEffect( () => {
		bridge.current.configure( { fonts: canvasFonts( gs ) } );
	}, [ gsRevision ] ); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect( () => {
		if ( config.postId ) {
			scheduler.current.schedule( tree );
		}
	}, [ tree, config.postId, gsRevision ] );

	useEffect( () => {
		bridge.current.setSelection( selectedId, selectedIds );
	}, [ selectedId, selectedIds ] );

	useEffect( () => {
		bridge.current.setHover( hoverId );
	}, [ hoverId ] );

	const size = useAreaSize( area );
	const layout = frameLayout( frameStyle( config.devices, device ), deviceWidth( config.devices, device ), size );
	scaleRef.current = layout.scale;

	const empty = tree.root.length === 0;

	return (
		<main
			ref={ area }
			className={ 'wee-canvas wee-canvas--' + device + ( layout.scale < 1 ? ' is-scaled' : '' ) }
			aria-label={ __( 'Page preview', 'wee-builder' ) }
			data-scale={ layout.scale < 1 ? layout.scale : undefined }
		>
			<div className="wee-canvas__frame" style={ layout.frame }>
				{ busy && ! painted && ! empty ? <div className="wee-canvas__shimmer" role="progressbar" aria-label={ __( 'Loading preview', 'wee-builder' ) } /> : null }
				<iframe
					ref={ iframe }
					className="wee-canvas__iframe"
					style={ layout.iframe || undefined }
					title={ __( 'Page preview', 'wee-builder' ) }
					src={ config.canvasUrl || 'about:blank' }
					onLoad={ () => bridge.current && bridge.current.ready() }
				/>
				{ drag.drag ? <div className={ 'wee-canvas__shield' + ( drag.allowed ? ' is-allowed' : '' ) } aria-hidden="true" /> : null }
				{ empty ? (
					<div className="wee-canvas__empty">
						<button type="button" className="wee-canvas__add" onClick={ () => dispatch( insertPreset( '1_1', 0 ) ) }>
							{ uiIcon( 'plus' ) }
							<span>{ __( 'Add your first container', 'wee-builder' ) }</span>
						</button>
					</div>
				) : null }
			</div>
		</main>
	);
}

export default Canvas;
