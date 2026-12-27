/**
 * Content tab: the element's schema fields (tab "content").
 */
import { __ } from '@wordpress/i18n';
import { useDispatch, useConfig } from '../../store/context';
import { updateContent, updateAdvanced } from '../../store/actions';
import { Field } from '../fields';
import { AccordionSection } from '../AccordionSection';
import { FieldGroups } from '../fields/FieldGroups';
export { groupFields } from '../fields/FieldGroups';
import { useRef, useState } from '@wordpress/element';
import { LinkRow } from '../fields/LinkRow';
import { IdRow, RailRow, AttributesRow, DisplayConditionsRow } from './GeneralExtras';
import { DynamicBinding, tagsForField, nextDynamic } from './DynamicBinding';
import { SlideToggle } from '../SlideToggle';
import { REL_TOKENS } from '../fields/LinkField';
import { fieldChanged, advancedChanged } from '../../model/defaults';
import { SectionParts } from './SectionParts';

/** wee-patch-1380: each element marks its own look settings; colours are always look. */
export function tabOf( field ) {
	return field.tab || ( field.type === 'color' ? 'style' : 'content' );
}

export function fieldsForTab( element, tab ) {
	return ( element.schema || [] ).filter( ( f ) => tabOf( f ) === tab );
}

const SETTINGS_TYPES = [ 'select', 'toggle', 'number', 'choose', 'url', 'link' ];

/**
 * Wee-only widgets have no Elementor counterpart, so Elementor's rule is used:
 * what the visitor reads (text, numbers shown, values) is Content, how the
 * element behaves (toggles, selects, layout numbers, links) is Settings.
 * These numbers are shown to visitors, so they sit in Content (wee-patch-152).
 */
export const CONTENT_FIELDS = Object.freeze( {
	counter: [ 'start', 'end', 'duration' ],
	'progress-bar': [ 'value' ],
	testimonial: [ 'rating' ],
} );

/** Elementor's General tab has a Content and a Settings section. */
export function sectionOf( field, type ) {
	if ( field.section === 'content' || field.section === 'settings' ) {
		return field.section;
	}
	if ( type === 'section-rail' ) {
		return 'settings'; // wee-patch-1366
	}
	if ( field.group ) {
		return 'content'; // wee-patch-1435: a group stays whole.
	}
	if ( type && ( CONTENT_FIELDS[ type ] || [] ).includes( field.key ) && field.type === 'number' ) {
		return 'content';
	}
	return SETTINGS_TYPES.includes( field.type ) ? 'settings' : 'content';
}

/* wee-patch-147 */
const NEWTAB = /^(target|newTab)$/;

/** The url field plus its "new tab" toggle and rel select become one Link row. */
export function linkParts( fields ) {
	const url = fields.find( ( f ) => f.type === 'url' );
	if ( ! url ) {
		return null;
	}
	return {
		url,
		newTab: fields.find( ( f ) => f.type === 'toggle' && NEWTAB.test( f.key ) ) || null,
		rel: fields.find( ( f ) => f.type === 'select' && f.key === 'rel' ) || null,
	};
}

function valueOf( node, element, field ) {
	return Object.prototype.hasOwnProperty.call( node.content, field.key ) ? node.content[ field.key ] : element.defaults[ field.key ];
}

const COMPACT_DYNAMIC = [ 'text', 'richtext', 'textarea' ];

const dynamicIcon = (
	<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
		<ellipse cx="12" cy="5" rx="8" ry="3" />
		<path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
	</svg>
);

function FieldItem( { node, element, field } ) {
	const dispatch = useDispatch();
	const { dynamicTags } = useConfig();
	const dynamic = ( node.advanced && node.advanced.dynamic ) || {};
	const bindable = tagsForField( dynamicTags, field.type ).length > 0;
	const binding = bindable && dynamic[ field.key ] ? dynamic[ field.key ] : null;
	const compact = bindable && COMPACT_DYNAMIC.includes( field.type );
	const [ pickerOpen, setPickerOpen ] = useState( false );
	const dynBtn = useRef( null );
	const bind = ( next ) => dispatch( updateAdvanced( node.id, { dynamic: nextDynamic( dynamic, field.key, next ) } ) );
	const showBinding = bindable && ( ! compact || pickerOpen || !! binding );
	return (
		<div className={ ( binding ? 'wee-field-bound' : '' ) + ( compact ? ' wee-field-dyn' : '' ) || undefined }>
			{ compact ? (
				<button
					ref={ dynBtn }
					type="button"
					className="wee-iconbtn wee-field-dyn__btn"
					aria-haspopup="dialog"
					aria-expanded={ pickerOpen }
					aria-label={ __( 'Dynamic tags', 'wee-builder' ) }
					title={ __( 'Dynamic tags', 'wee-builder' ) }
					onClick={ () => setPickerOpen( ! pickerOpen ) }
				>
					{ dynamicIcon }
				</button>
			) : null }
			{ binding ? (
				<p className="wee-field-bound__label">{ field.label }</p>
			) : (
				<Field field={ field } value={ valueOf( node, element, field ) } onChange={ ( v ) => dispatch( updateContent( node.id, { [ field.key ]: v } ) ) } />
			) }
			{ showBinding ? (
				<DynamicBinding
					field={ field }
					tags={ dynamicTags }
					binding={ binding }
					onChange={ bind }
					{ ...( compact ? { open: pickerOpen, onOpenChange: setPickerOpen, anchorRef: dynBtn } : {} ) }
				/>
			) : null }
		</div>
	);
}

export function SchemaFields( { node, element, tab, only } ) {
	return (
		<FieldGroups // wee-patch-1442
			fields={ fieldsForTab( element, tab ).filter( ( f ) => ! only || only( f ) ) }
			modified={ ( field ) => fieldChanged( node, element, field ) }
			render={ ( field ) => <FieldItem key={ field.key } node={ node } element={ element } field={ field } /> }
		/>
	);
}

function LinkItem( { node, element, parts } ) {
	const dispatch = useDispatch();
	const { dynamicTags } = useConfig();
	const { url, newTab, rel } = parts;
	const dynamic = ( node.advanced && node.advanced.dynamic ) || {};
	const bindable = tagsForField( dynamicTags, url.type ).length > 0;
	const binding = bindable && dynamic[ url.key ] ? dynamic[ url.key ] : null;
	const bind = ( next ) => dispatch( updateAdvanced( node.id, { dynamic: nextDynamic( dynamic, url.key, next ) } ) );
	return (
		<LinkRow
			label={ url.label }
			url={ valueOf( node, element, url ) }
			newTab={ newTab ? valueOf( node, element, newTab ) === true : false }
			showNewTab={ !! newTab }
			bound={ !! binding }
			onChange={ ( next ) =>
				dispatch( updateContent( node.id, { [ url.key ]: next.url, ...( newTab ? { [ newTab.key ]: next.newTab } : {} ) } ) )
			}
		>
			{ rel ? <FieldItem node={ node } element={ element } field={ rel } /> : null }
			{ bindable ? <DynamicBinding field={ url } tags={ dynamicTags } binding={ binding } onChange={ bind } /> : null }
		</LinkRow>
	);
}

/* wee-patch-148 */
/** A composite `link` field ({url,target,rel}) shown as Elementor's Link row. */
function CompositeLinkItem( { node, element, field } ) {
	const dispatch = useDispatch();
	const { dynamicTags } = useConfig();
	const raw = valueOf( node, element, field );
	const link = { url: raw && typeof raw.url === 'string' ? raw.url : '', target: raw && raw.target === '_blank' ? '_blank' : '', rel: raw && typeof raw.rel === 'string' ? raw.rel : '' };
	const rel = link.rel.split( /\s+/ ).filter( Boolean );
	const dynamic = ( node.advanced && node.advanced.dynamic ) || {};
	const bindable = tagsForField( dynamicTags, field.type ).length > 0;
	const binding = bindable && dynamic[ field.key ] ? dynamic[ field.key ] : null;
	const save = ( next ) => dispatch( updateContent( node.id, { [ field.key ]: next } ) );
	const setRel = ( token, on ) => save( { ...link, rel: REL_TOKENS.filter( ( t ) => ( t === token ? on : rel.includes( t ) ) ).join( ' ' ) } );
	return (
		<LinkRow
			label={ field.label }
			url={ link.url }
			newTab={ link.target === '_blank' }
			bound={ !! binding }
			onChange={ ( next ) => save( { ...link, url: next.url, target: next.newTab ? '_blank' : '' } ) }
		>
			{ REL_TOKENS.map( ( token ) => (
				<SlideToggle key={ token } label={ 'rel="' + token + '"' } checked={ rel.includes( token ) } onChange={ ( on ) => setRel( token, on ) } />
			) ) }
			{ bindable ? <DynamicBinding field={ field } tags={ dynamicTags } binding={ binding } onChange={ ( next ) => dispatch( updateAdvanced( node.id, { dynamic: nextDynamic( dynamic, field.key, next ) } ) ) } /> : null }
		</LinkRow>
	);
}

function FieldList( { node, element, fields } ) {
	return (
		<FieldGroups
			fields={ fields }
			modified={ ( field ) => fieldChanged( node, element, field ) }
			render={ ( field ) => (
				field.type === 'link' ? (
					<CompositeLinkItem key={ field.key } node={ node } element={ element } field={ field } />
				) : (
					<FieldItem key={ field.key } node={ node } element={ element } field={ field } />
				)
			) }
		/>
	);
}

/** One element's General fields, the same ones it shows when selected (wee-patch-1379). */
export function ElementFields( { node, element } ) {
	const fields = fieldsForTab( element, 'content' );
	const parts = linkParts( fields );
	const consumed = parts ? [ parts.url, parts.newTab, parts.rel ].filter( Boolean ) : [];
	return (
		<>
			<FieldList node={ node } element={ element } fields={ fields.filter( ( f ) => ! consumed.includes( f ) ) } />
			{ parts ? <LinkItem node={ node } element={ element } parts={ parts } /> : null }
		</>
	);
}

export function ContentTab( { node, element } ) {
	const dispatch = useDispatch();
	const fields = fieldsForTab( element, 'content' );
	const parts = linkParts( fields );
	const consumed = parts ? [ parts.url, parts.newTab, parts.rel ].filter( Boolean ) : [];
	const contentFields = fields.filter( ( f ) => sectionOf( f, element.type ) === 'content' );
	const settingsFields = fields.filter( ( f ) => sectionOf( f, element.type ) === 'settings' && ! consumed.includes( f ) );
	const adv = { hideOn: [], cssId: '', cssClass: '', ...node.advanced };
	const hideOn = Array.isArray( adv.hideOn ) ? adv.hideOn : [];
	const set = ( patch ) => dispatch( updateAdvanced( node.id, patch ) );
	const contentModified = contentFields.some( ( f ) => fieldChanged( node, element, f ) );
	const settingsModified = fields.some( ( f ) => sectionOf( f, element.type ) === 'settings' && fieldChanged( node, element, f ) ) || advancedChanged( node, element, [ 'cssClass', 'hideOn', 'dynamic', 'railShow', 'railLabel' ] );
	return (
		<div className="wee-general-tab">
			<SectionParts node={ node } />
			{ contentFields.length ? (
				<AccordionSection title={ __( 'Content', 'wee-builder' ) } className="wee-section--content" modified={ contentModified } defaultOpen>
					<FieldList node={ node } element={ element } fields={ contentFields } />
				</AccordionSection>
			) : null }
			<AccordionSection title={ __( 'Settings', 'wee-builder' ) } className="wee-section--settings" modified={ settingsModified } defaultOpen>
				<FieldList node={ node } element={ element } fields={ settingsFields } />
				{ parts ? <LinkItem node={ node } element={ element } parts={ parts } /> : null }
				<IdRow value={ adv.cssId } onChange={ ( v ) => set( { cssId: v } ) } />
				<RailRow show={ !! adv.railShow } label={ adv.railLabel || '' } onChange={ set } />
				<AttributesRow value={ adv.cssClass } onChange={ ( v ) => set( { cssClass: v } ) } />
				<DisplayConditionsRow hideOn={ hideOn } onChange={ ( v ) => set( { hideOn: v } ) } />
			</AccordionSection>
		</div>
	);
}

export default ContentTab;
