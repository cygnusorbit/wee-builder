/**
 * Elementor's Link control: a "Link" row with a + button. Opened (or when a
 * URL exists) it shows the URL box with a search icon and "Open in a new
 * tab". The - button removes the link. `children` are extra rows (rel).
 */
import { __ } from '@wordpress/i18n';
import { useId, useState } from '@wordpress/element';
import { SlideToggle } from '../SlideToggle';
import { safeHref } from '../../support/safeHref';

const plus = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
		<path d="M12 5v14M5 12h14" />
	</svg>
);
const minus = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
		<path d="M5 12h14" />
	</svg>
);
const search = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
		<circle cx="11" cy="11" r="7" />
		<path d="m20 20-3.5-3.5" />
	</svg>
);

export function LinkRow( { label, url, newTab, showNewTab = true, bound = false, onChange, children } ) {
	const id = useId();
	const hasUrl = typeof url === 'string' && url !== '';
	const [ open, setOpen ] = useState( hasUrl );
	const expanded = open || hasUrl || bound;
	const bad = hasUrl && safeHref( url ) === '';
	const toggle = () => {
		if ( expanded ) {
			setOpen( false );
			onChange( { url: '', newTab: false } );
		} else {
			setOpen( true );
		}
	};
	return (
		<div className={ 'wee-linkrow' + ( expanded ? ' is-open' : '' ) }>
			<div className="wee-linkrow__head">
				<span id={ id + '-l' } className="wee-linkrow__label">
					{ label || __( 'Link', 'wee-builder' ) }
				</span>
				<button type="button" className="wee-iconbtn" aria-expanded={ expanded } aria-label={ __( 'Toggle link', 'wee-builder' ) } onClick={ toggle }>
					{ expanded ? minus : plus }
				</button>
			</div>
			{ expanded ? (
				<div className="wee-linkrow__body">
					{ bound ? null : (
					<div className={ 'wee-linkrow__url' + ( bad ? ' has-error' : '' ) }>
						<span className="wee-linkrow__search">{ search }</span>
						<input
							type="url"
							inputMode="url"
							className="wee-input"
							aria-label={ __( 'Link URL', 'wee-builder' ) }
							aria-invalid={ bad ? 'true' : undefined }
							placeholder={ __( 'Type or paste your URL', 'wee-builder' ) }
							value={ url || '' }
							onChange={ ( e ) => onChange( { url: e.target.value, newTab: !! newTab } ) }
						/>
					</div>
					) }
					{ bad ? <p className="wee-field__help">{ __( 'This link is not allowed and will be removed.', 'wee-builder' ) }</p> : null }
					{ showNewTab ? (
						<SlideToggle label={ __( 'Open in a new tab', 'wee-builder' ) } checked={ !! newTab } onChange={ ( on ) => onChange( { url: url || '', newTab: on } ) } />
					) : null }
					{ children }
				</div>
			) : null }
		</div>
	);
}

export default LinkRow;
