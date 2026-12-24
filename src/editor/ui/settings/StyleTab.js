/**
 * Style tab: one section per style group of the element, values for the
 * current device. A device icon next to each label shows which device is
 * being edited; it is highlighted when this device has its own value. Empty
 * fields show the inherited value as placeholder.
 */
import { __ } from '@wordpress/i18n';
import { Fragment, useState } from '@wordpress/element';
import { useSelect, useDispatch } from '../../store/context';
import { updateStyle, updateAdvanced } from '../../store/actions';
import { Field } from '../fields';
import { AccordionSection } from '../AccordionSection';
import { inheritedValue } from '../../style/styleGroups';
import { sectionsFor } from '../../style/elementorSections';
import { chooseIcon } from '../../icons/choose-icons';
import { SchemaFields, fieldsForTab } from './ContentTab';
import { ClassesControl } from './ClassesControl';
import { styleChanged, styleKeyMatcher } from '../../model/defaults';

export function ValueDot( { set, inherited } ) {
	if ( ! set && ! inherited ) {
		return null;
	}
	const text = set ? __( 'This is the final value', 'wee-builder' ) : __( 'This has value from another style', 'wee-builder' );
	return (
		<span className={ 'wee-value-dot ' + ( set ? 'is-set' : 'is-inherited' ) } role="img" aria-label={ text } title={ text }>
			<span className="wee-value-dot__dot" />
		</span>
	);
}

const STATE_CHOICES = [
	{ key: '', label: __( 'Normal', 'wee-builder' ) },
	{ key: 'hover', label: __( 'Hover', 'wee-builder' ) },
	{ key: 'focus', label: __( 'Focus', 'wee-builder' ) },
	{ key: 'active', label: __( 'Pressed', 'wee-builder' ) },
	{ key: 'slide', label: __( 'Active slide', 'wee-builder' ) },
];

function SectionFields( { section, node, own, state, device, onChange } ) {
	const [ more, setMore ] = useState( false );
	const hasMore = section.fields.some( ( f ) => f.more );
	const current = {
		display: own.display || inheritedValue( node.style, device, 'display' ) || '',
		position: own.position || inheritedValue( node.style, device, 'position' ) || '',
	};
	const met = ( when ) => ! when || Object.keys( when ).every( ( k ) => when[ k ].includes( current[ k ] ) );
	const shown = section.fields.filter( ( f ) => ( ! f.more || more ) && met( f.when ) );
	const firstMore = section.fields.find( ( f ) => f.more && met( f.when ) );
	const moreButton = (
		<button key="wee-more" type="button" className="wee-section__more" aria-expanded={ more } onClick={ () => setMore( ( m ) => ! m ) }>
			<span>{ more ? __( 'Show less', 'wee-builder' ) : __( 'Show more', 'wee-builder' ) }</span>
			<span className={ 'wee-section__more-chevron' + ( more ? ' is-open' : '' ) }>{ chooseIcon( 'chevron' ) }</span>
		</button>
	);
	return (
		<>
			{ shown.map( ( field ) => {
				const has = Object.prototype.hasOwnProperty.call( own, field.key );
				const locked = !! field.lock && ! met( field.lock.when );
				const control = (
					<Field
						key={ field.key }
						field={ field }
						own={ field.settings || field.type === 'font' ? own : undefined }
						onPatch={ field.settings || field.type === 'font' ? ( k, v ) => onChange( k, v ) : undefined }
						value={ has ? own[ field.key ] : undefined }
						placeholder={ state ? undefined : inheritedValue( node.style, device, field.key ) }
						indicator={ <ValueDot set={ has } inherited={ ! has && ! state && inheritedValue( node.style, device, field.key ) !== undefined && inheritedValue( node.style, device, field.key ) !== '' } /> }
						hidden={ field.type === 'layers' || field.type === 'overlay' ? ( ( node.advanced && node.advanced.layersOff && node.advanced.layersOff[ device + ':' + field.key ] ) || [] ) : undefined }
						onChange={ ( v, off ) => onChange( field.key, v, field.type === 'layers' || field.type === 'overlay' ? off : undefined ) }
					/>
				);
				const body = locked ? (
					<div key={ field.key } className="wee-lock" tabIndex={ 0 } data-tip-title={ field.label } data-tip={ field.lock.note }>
						<div className="wee-lock__body" inert="" aria-disabled="true">
							{ control }
						</div>
					</div>
				) : (
					control
				);
				const lead = hasMore && more && firstMore && firstMore.key === field.key ? moreButton : null;
				return field.divider || lead ? (
					<Fragment key={ field.key }>
						{ lead }
						{ field.divider ? <hr className="wee-section__divider" /> : null }
						{ body }
					</Fragment>
				) : (
					body
				);
			} ) }
			{ hasMore && ! more ? moreButton : null }
		</>
	);
}

export function StyleTab( { node, element } ) {
	const screen = useSelect( ( s ) => s.device );
	const [ state, setState ] = useState( '' );
	const device = state || screen;
	const dispatch = useDispatch();
	const sections = sectionsFor( element.styleGroups );
	const own = ( node.style && node.style[ device ] ) || {};

	return (
		<div className="wee-style-tab">
			<ClassesControl node={ node } state={ state } states={ STATE_CHOICES } onState={ setState } />
			{ state ? (
				<p className="wee-panel__hint">{ __( 'State styles apply on every screen size.', 'wee-builder' ) }</p>
			) : null }
			{ sections.map( ( section ) => (
				<AccordionSection key={ section.key } title={ section.label } defaultOpen={ false } className={ 'wee-section--' + section.key } modified={ styleChanged( node, element, styleKeyMatcher( section.fields.map( ( f ) => f.key ) ) ) }>
					<SectionFields
						section={ section }
						node={ node }
						own={ own }
						state={ state }
						device={ device }
						onChange={ ( key, v, off ) => dispatch( updateStyle( node.id, device, { [ key ]: v === '' ? null : v }, Array.isArray( off ) ? { [ key ]: off } : undefined ) ) }
					/>
				</AccordionSection>
			) ) }
			{ fieldsForTab( element, 'style' ).length ? <SchemaFields node={ node } element={ element } tab="style" /> : null }
			{ ! sections.length ? <p className="wee-panel__empty">{ __( 'This element has no style settings.', 'wee-builder' ) }</p> : null }
		</div>
	);
}

export default StyleTab;
