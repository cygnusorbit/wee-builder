/**
 * The template as it looks: its tree is rendered by the server (POST /render,
 * the same call as the canvas) and shown in a sandboxed iframe scaled to the
 * card, with the canvas's own stylesheets and global-style tokens. Rendered
 * only once the card is on screen; until then (or if it fails) the element
 * icons stand in.
 */
import { useEffect, useRef, useState } from '@wordpress/element';
import { useApi, useConfig } from '../../store/context';
import { elementIcon } from '../../icons/element-icons';

const DESIGN_WIDTH = 1280;
const cache = new Map();

/** Stylesheets, tokens and fonts of the canvas page, so the thumbnail matches. */
function canvasHead() {
	const frame = document.querySelector( 'iframe.wee-canvas__iframe' );
	let doc = null;
	try {
		doc = frame && frame.contentDocument;
	} catch ( e ) {
		doc = null;
	}
	if ( ! doc || ! doc.head ) {
		return '';
	}
	return Array.from( doc.head.querySelectorAll( 'link[rel="stylesheet"], style' ) )
		.map( ( n ) => n.outerHTML )
		.join( '' );
}

export function srcDocFor( head, rendered ) {
	return (
		'<!doctype html><html><head><meta charset="utf-8">' +
		head +
		'<style>' +
		( rendered.css || '' ) +
		'</style><style>html,body{margin:0}body{overflow:hidden;background:var(--wee-color-bg,#fff);color:var(--wee-color-text,inherit);font-family:var(--wee-font-body,inherit)}</style></head><body class="wee-canvas-body"><div class="wee-builder">' +
		( rendered.html || '' ) +
		'</div></body></html>'
	);
}

export function TemplateThumb( { template, library, large = false, height = 220 } ) {
	const api = useApi();
	const config = useConfig();
	const wrap = useRef( null );
	const key = String( template.id );
	const [ doc, setDoc ] = useState( cache.get( key ) || null );
	const [ failed, setFailed ] = useState( false );
	const [ width, setWidth ] = useState( 0 );
	const [ seen, setSeen ] = useState( typeof window.IntersectionObserver !== 'function' );
	const [ full, setFull ] = useState( 0 );

	useEffect( () => {
		const node = wrap.current;
		if ( ! node ) {
			return undefined;
		}
		const measure = () => setWidth( node.clientWidth );
		measure();
		let ro = null;
		if ( typeof window.ResizeObserver === 'function' ) {
			ro = new window.ResizeObserver( measure );
			ro.observe( node );
		}
		let io = null;
		if ( typeof window.IntersectionObserver === 'function' ) {
			io = new window.IntersectionObserver( ( entries ) => entries.some( ( e ) => e.isIntersecting ) && setSeen( true ) );
			io.observe( node );
		}
		return () => {
			if ( ro ) {
				ro.disconnect();
			}
			if ( io ) {
				io.disconnect();
			}
		};
	}, [] );

	useEffect( () => {
		if ( ! seen || doc || failed ) {
			return undefined;
		}
		let live = true;
		library.store
			.fetchTree( template )
			.then( ( t ) => api.renderDocument( config.postId, t && t.tree ) )
			.then( ( rendered ) => {
				const html = srcDocFor( canvasHead(), rendered || {} );
				cache.set( key, html );
				if ( live ) {
					setDoc( html );
				}
			} )
			.catch( () => live && setFailed( true ) );
		return () => {
			live = false;
		};
	}, [ seen, doc, failed ] ); // eslint-disable-line react-hooks/exhaustive-deps

	const scale = ( width || 280 ) / DESIGN_WIDTH;
	const types = Array.isArray( template.preview ) ? template.preview : [];
	const boxHeight = large ? undefined : height;
	return (
		<div ref={ wrap } className={ 'wee-thumb' + ( large ? ' wee-thumb--large' : '' ) } style={ { height: boxHeight } }>
			{ doc ? (
				<iframe
					className="wee-thumb__frame"
					title={ template.title }
					tabIndex={ -1 }
					sandbox="allow-same-origin"
					srcDoc={ doc }
					onLoad={ ( event ) => {
						if ( large ) {
							try {
								setFull( event.target.contentDocument.documentElement.scrollHeight );
							} catch ( e ) {
								setFull( 0 );
							}
						}
					} }
					style={ {
						width: DESIGN_WIDTH,
						height: large ? full || 1600 : Math.ceil( height / scale ),
						transform: 'scale(' + scale + ')',
					} }
				/>
			) : (
				<span className="wee-thumb__icons" aria-hidden="true">
					{ types.map( ( type ) => (
						<span key={ type } className="wee-template__type">
							{ elementIcon( type ) }
						</span>
					) ) }
				</span>
			) }
			{ large && doc ? <span className="wee-thumb__sizer" style={ { height: Math.ceil( ( full || 1600 ) * scale ) } } /> : null }
		</div>
	);
}

export default TemplateThumb;
