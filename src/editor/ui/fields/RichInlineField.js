/**
 * Elementor-style inline text editor for Title, Paragraph and Button text:
 * a boxed toolbar (clear, bold, italic, underline, strikethrough,
 * superscript, subscript, link) over a contenteditable area. The value is
 * HTML limited to Model\Sanitizer::RICHTEXT_TAGS (sanitizeRichText is the
 * same allow-list as the server). execCommand is the one editing API that
 * behaves the same in Chrome, Safari, Firefox and Edge.
 */
import { __ } from '@wordpress/i18n';
import { useId, useRef, useEffect, useState, useContext } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { sanitizeRichText } from '../../support/richtext';
import { richtextHref } from '../../support/safeHref';
import { EditorContext } from '../../store/context';

/** Browsers write <strike>/<del> for strikethrough; the allow-list has <s>. */
export function normalizeEdited( html ) {
	return String( html || '' )
		.replace( /<(\/?)(strike|del)\b[^>]*>/gi, '<$1s>' )
		.replace( /<div><br\s*\/?><\/div>/gi, '<br>' )
		.replace( /<\/div><div>/gi, '<br>' )
		.replace( /<\/?div>/gi, '' );
}

export function cleanEdited( html, text ) {
	if ( ! String( text || '' ).replace( / /g, ' ' ).trim() ) {
		return '';
	}
	return sanitizeRichText( normalizeEdited( html ) );
}

const icon = ( d ) => (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
		<path d={ d } />
	</svg>
);

const TOOLS = [
	{ cmd: 'bold', label: __( 'Bold', 'wee-builder' ), glyph: <b>B</b> },
	{ cmd: 'italic', label: __( 'Italic', 'wee-builder' ), glyph: <i>I</i> },
	{ cmd: 'underline', label: __( 'Underline', 'wee-builder' ), glyph: <u>T</u> },
	{ cmd: 'strikeThrough', label: __( 'Strikethrough', 'wee-builder' ), glyph: <s>T</s> },
	{ cmd: 'superscript', label: __( 'Superscript', 'wee-builder' ), glyph: <span>x<sup>2</sup></span> },
	{ cmd: 'subscript', label: __( 'Subscript', 'wee-builder' ), glyph: <span>x<sub>2</sub></span> },
];

/* wee-patch-151 */
const sparkle = (
	<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" focusable="false">
		<path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
	</svg>
);

export function RichInlineField( { field, value, onChange } ) {
	const id = useId();
	// Works without the store too (field tests): fall back to the page's editor config.
	const ctx = useContext( EditorContext );
	const config = ( ctx && ctx.config ) || window.weeEditorConfig || {};
	const [ busy, setBusy ] = useState( false );
	const [ note, setNote ] = useState( null );
	const area = useRef( null );
	const range = useRef( null );
	const html = typeof value === 'string' ? value : '';
	const [ linking, setLinking ] = useState( false );
	const [ href, setHref ] = useState( '' );

	useEffect( () => {
		const el = area.current;
		if ( el && document.activeElement !== el && el.innerHTML !== html ) {
			el.innerHTML = html;
		}
	}, [ html ] );

	const emit = () => {
		const el = area.current;
		if ( el ) {
			onChange( cleanEdited( el.innerHTML, el.textContent ) );
		}
	};
	const run = ( cmd ) => {
		const el = area.current;
		if ( ! el ) {
			return;
		}
		el.focus();
		try {
			document.execCommand( 'styleWithCSS', false, false );
		} catch ( e ) {} // eslint-disable-line no-empty
		document.execCommand( cmd, false, null );
		emit();
	};
	const clear = () => {
		const el = area.current;
		if ( ! el ) {
			return;
		}
		el.focus();
		document.execCommand( 'removeFormat', false, null );
		document.execCommand( 'unlink', false, null );
		emit();
	};
	const openLink = () => {
		const sel = window.getSelection();
		range.current = sel && sel.rangeCount ? sel.getRangeAt( 0 ).cloneRange() : null;
		setLinking( ( on ) => ! on );
	};
	const applyLink = () => {
		const el = area.current;
		const safe = richtextHref( href.trim() );
		if ( ! el ) {
			return;
		}
		el.focus();
		const sel = window.getSelection();
		if ( range.current && sel ) {
			sel.removeAllRanges();
			sel.addRange( range.current );
		}
		if ( safe ) {
			document.execCommand( 'createLink', false, safe );
		} else {
			document.execCommand( 'unlink', false, null );
		}
		setLinking( false );
		setHref( '' );
		emit();
	};
	const onKeyDown = ( event ) => {
		if ( event.key === 'Enter' ) {
			event.preventDefault();
			if ( ! document.execCommand( 'insertLineBreak' ) ) {
				document.execCommand( 'insertHTML', false, '<br>' );
			}
			emit();
		}
	};
	const onPaste = ( event ) => {
		event.preventDefault();
		const text = ( event.clipboardData || window.clipboardData ).getData( 'text/plain' );
		document.execCommand( 'insertText', false, text );
		emit();
	};
	const keep = ( event ) => event.preventDefault();
	const improve = async () => {
		const el = area.current;
		const text = el ? cleanEdited( el.innerHTML, el.textContent ) : '';
		if ( busy ) {
			return;
		}
		if ( ! text ) {
			setNote( { text: __( 'Write some text first.', 'wee-builder' ) } );
			return;
		}
		setBusy( true );
		setNote( null );
		try {
			const res = await window.fetch( config.restRoot + 'wee-builder/v1/ai/improve', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': config.nonce },
				body: JSON.stringify( { text } ),
			} );
			const data = await res.json();
			if ( res.ok && data && typeof data.text === 'string' ) {
				onChange( cleanEdited( data.text, data.text.replace( /<[^>]*>/g, '' ) ) );
			} else {
				setNote( {
					text: ( data && data.message ) || __( 'Improve failed.', 'wee-builder' ),
					url: data && data.data && data.data.settingsUrl,
				} );
			}
		} catch ( e ) {
			setNote( { text: __( 'The AI service could not be reached.', 'wee-builder' ) } );
		}
		setBusy( false );
	};

	return (
		<FieldWrap id={ id } label={ field.label } help={ field.help } className="wee-field--rich">
			<button type="button" className="wee-richinline__improve" disabled={ busy } onClick={ improve }>
				{ sparkle }
				<span>{ busy ? __( 'Improving…', 'wee-builder' ) : __( 'Improve', 'wee-builder' ) }</span>
			</button>
			{ note ? (
				<p className="wee-richinline__note" role="status">
					{ note.text }{ ' ' }
					{ note.url ? (
						<a href={ note.url } target="_blank" rel="noopener noreferrer">
							{ __( 'Open settings', 'wee-builder' ) }
						</a>
					) : null }
				</p>
			) : null }
			<div className="wee-richinline">
				<div className="wee-richinline__bar" role="toolbar" aria-label={ __( 'Text formatting', 'wee-builder' ) }>
					<button type="button" className="wee-richinline__tool" aria-label={ __( 'Clear', 'wee-builder' ) } title={ __( 'Clear', 'wee-builder' ) } onMouseDown={ keep } onClick={ clear }>
						{ icon( 'M5 12h14' ) }
					</button>
					{ TOOLS.map( ( t ) => (
						<button key={ t.cmd } type="button" className="wee-richinline__tool" aria-label={ t.label } title={ t.label } onMouseDown={ keep } onClick={ () => run( t.cmd ) }>
							{ t.glyph }
						</button>
					) ) }
					<button type="button" className={ 'wee-richinline__tool' + ( linking ? ' is-on' : '' ) } aria-label={ __( 'Link', 'wee-builder' ) } aria-expanded={ linking } title={ __( 'Link', 'wee-builder' ) } onMouseDown={ keep } onClick={ openLink }>
						{ icon( 'M10 13a5 5 0 0 0 7.07 0l2-2a5 5 0 0 0-7.07-7.07l-1 1M14 11a5 5 0 0 0-7.07 0l-2 2a5 5 0 0 0 7.07 7.07l1-1' ) }
					</button>
				</div>
				{ linking ? (
					<div className="wee-richinline__link">
						<input
							type="url"
							className="wee-input"
							aria-label={ __( 'Link URL', 'wee-builder' ) }
							placeholder={ __( 'Type or paste your URL', 'wee-builder' ) }
							value={ href }
							onChange={ ( e ) => setHref( e.target.value ) }
							onKeyDown={ ( e ) => {
								if ( e.key === 'Enter' ) {
									e.preventDefault();
									applyLink();
								}
							} }
						/>
						<button type="button" className="wee-richinline__apply" onClick={ applyLink }>
							{ __( 'Apply', 'wee-builder' ) }
						</button>
					</div>
				) : null }
				<div
					id={ id }
					ref={ area }
					className="wee-richinline__area"
					contentEditable
					suppressContentEditableWarning
					role="textbox"
					aria-multiline="true"
					aria-label={ field.label }
					data-placeholder={ field.placeholder || '' }
					onInput={ emit }
					onBlur={ emit }
					onKeyDown={ onKeyDown }
					onPaste={ onPaste }
				/>
			</div>
		</FieldWrap>
	);
}

export default RichInlineField;
