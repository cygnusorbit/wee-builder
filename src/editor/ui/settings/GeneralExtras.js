/**
 * Rows at the end of every General tab: ID, Attributes, Display Conditions.
 * Same layout as Elementor (label left, control right, 1px dividers).
 */
import { __ } from '@wordpress/i18n';
import { useId, useState } from '@wordpress/element';
import { SlideToggle } from '../SlideToggle';
import { DEVICES } from '../../model/tree';

export function deviceLabel( device ) {
	return {
		desktop: __( 'Hide on desktop', 'wee-builder' ),
		tablet: __( 'Hide on tablet', 'wee-builder' ),
		mobile: __( 'Hide on mobile', 'wee-builder' ),
	}[ device ];
}

const plus = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
		<path d="M12 5v14M5 12h14" />
	</svg>
);
const conditions = (
	<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
		<circle cx="12" cy="5" r="2" />
		<circle cx="6" cy="18" r="2" />
		<circle cx="18" cy="18" r="2" />
		<path d="M12 7v4M12 11 7 16M12 11l5 5" />
	</svg>
);

export function RailRow( { show, label, onChange } ) {
	const id = useId();
	return (
		<>
			<div className="wee-field wee-extra">
				<SlideToggle label={ __( 'Show in section rail', 'wee-builder' ) } checked={ show } onChange={ ( v ) => onChange( { railShow: v } ) } />
			</div>
			{ show ? (
				<div className="wee-field wee-field--row wee-extra">
					<label className="wee-field__label" htmlFor={ id }>
						<span>{ __( 'Rail label', 'wee-builder' ) }</span>
					</label>
					<div className="wee-field__control">
						<input id={ id } className="wee-input" type="text" maxLength={ 40 } placeholder={ __( 'Uses the heading', 'wee-builder' ) } value={ label } onChange={ ( e ) => onChange( { railLabel: e.target.value } ) } />
					</div>
				</div>
			) : null }
		</>
	);
}

export function IdRow( { value, onChange } ) {
	const id = useId();
	return (
		<div className="wee-field wee-field--row wee-extra">
			<label className="wee-field__label" htmlFor={ id }>
				<span>{ __( 'ID', 'wee-builder' ) }</span>
			</label>
			<div className="wee-field__control">
				<input id={ id } className="wee-input" type="text" value={ value } onChange={ ( e ) => onChange( e.target.value ) } />
			</div>
		</div>
	);
}

/* wee-patch-151: Elementor's Pro crown beside Attributes and Display Conditions. Always drawn; a white-label build hides it with `.wee-crown{display:none}`. */
const crown = (
	<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" focusable="false">
		<path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z" />
	</svg>
);

function Crown() {
	return (
		<span className="wee-crown" title={ __( 'Pro feature', 'wee-builder' ) } role="img" aria-label={ __( 'Pro feature', 'wee-builder' ) }>
			{ crown }
		</span>
	);
}

function ExpandRow( { label, button, expanded, onToggle, children } ) {
	return (
		<div className={ 'wee-expandrow' + ( expanded ? ' is-open' : '' ) }>
			<div className="wee-expandrow__head">
				<span className="wee-expandrow__label">
					{ label }
					<Crown />
				</span>
				<button type="button" className="wee-iconbtn" aria-expanded={ expanded } aria-label={ label } onClick={ onToggle }>
					{ button }
				</button>
			</div>
			{ expanded ? <div className="wee-expandrow__body">{ children }</div> : null }
		</div>
	);
}

export function AttributesRow( { value, onChange } ) {
	const id = useId();
	const [ open, setOpen ] = useState( !! value );
	const expanded = open || !! value;
	return (
		<ExpandRow label={ __( 'Attributes', 'wee-builder' ) } button={ plus } expanded={ expanded } onToggle={ () => setOpen( ! expanded ) }>
			<div className="wee-field">
				<label className="wee-field__label" htmlFor={ id }>
					<span>{ __( 'CSS classes', 'wee-builder' ) }</span>
				</label>
				<div className="wee-field__control">
					<input id={ id } className="wee-input" type="text" value={ value } onChange={ ( e ) => onChange( e.target.value ) } />
				</div>
				<p className="wee-field__help">{ __( 'Separate classes with spaces.', 'wee-builder' ) }</p>
			</div>
		</ExpandRow>
	);
}

export function DisplayConditionsRow( { hideOn, onChange } ) {
	const [ open, setOpen ] = useState( hideOn.length > 0 );
	const expanded = open || hideOn.length > 0;
	return (
		<ExpandRow label={ __( 'Display Conditions', 'wee-builder' ) } button={ conditions } expanded={ expanded } onToggle={ () => setOpen( ! expanded ) }>
			{ DEVICES.map( ( d ) => (
				<SlideToggle
					key={ d }
					label={ deviceLabel( d ) }
					checked={ hideOn.includes( d ) }
					onChange={ ( on ) => onChange( on ? [ ...hideOn, d ] : hideOn.filter( ( x ) => x !== d ) ) }
				/>
			) ) }
		</ExpandRow>
	);
}
