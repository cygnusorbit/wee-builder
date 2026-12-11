/**
 * Elementor-style Interactions editor for one element: a list of interactions
 * (+ adds one); each row reads "On scroll into view: Fade in" with Play and
 * Remove, and opens Details / Settings. Data: node.advanced.interactions,
 * cleaned by src/editor/model/interactions.js (same rules as PHP).
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useDispatch } from '../../store/context';
import { updateAdvanced } from '../../store/actions';
import { Field } from '../fields';
import { SlideToggle } from '../SlideToggle';
import { uiIcon } from '../../icons/ui-icons';
import {
	MAX_INTERACTIONS,
	DEVICES,
	CUSTOM,
	cleanInteraction,
	defaultInteraction,
	interactionLabel,
} from '../../model/interactions';

const opts = ( pairs ) => pairs.map( ( [ value, label ] ) => ( { value, label } ) );

const TRIGGER_OPTIONS = opts( [
	[ 'load', __( 'Page load', 'wee-builder' ) ],
	[ 'view', __( 'Scroll into view', 'wee-builder' ) ],
	[ 'scroll', __( 'While scrolling', 'wee-builder' ) ],
	[ 'hover', __( 'Hover', 'wee-builder' ) ],
	[ 'click', __( 'Click', 'wee-builder' ) ],
] );
const EFFECT_OPTIONS = opts( [
	[ 'fade', __( 'Fade', 'wee-builder' ) ],
	[ 'slide', __( 'Slide', 'wee-builder' ) ],
	[ 'scale', __( 'Scale', 'wee-builder' ) ],
	[ 'custom', __( 'Custom', 'wee-builder' ) ],
] );
const TYPE_OPTIONS = opts( [ [ 'in', __( 'In', 'wee-builder' ) ], [ 'out', __( 'Out', 'wee-builder' ) ] ] );
const DIRECTION_OPTIONS = opts( [
	[ 'top', __( 'Top', 'wee-builder' ) ],
	[ 'bottom', __( 'Bottom', 'wee-builder' ) ],
	[ 'left', __( 'Left', 'wee-builder' ) ],
	[ 'right', __( 'Right', 'wee-builder' ) ],
] );
const REPEAT_OPTIONS = opts( [
	[ '', __( 'None', 'wee-builder' ) ],
	[ 'times', __( 'Times', 'wee-builder' ) ],
	[ 'loop', __( 'Loop', 'wee-builder' ) ],
] );
const EASING_OPTIONS = opts( [
	[ 'easeIn', __( 'Ease in', 'wee-builder' ) ],
	[ 'easeInOut', __( 'Ease in out', 'wee-builder' ) ],
	[ 'easeOut', __( 'Ease out', 'wee-builder' ) ],
	[ 'backIn', __( 'Back in', 'wee-builder' ) ],
	[ 'backInOut', __( 'Back in out', 'wee-builder' ) ],
	[ 'backOut', __( 'Back out', 'wee-builder' ) ],
	[ 'linear', __( 'Linear', 'wee-builder' ) ],
] );
const RELATIVE_OPTIONS = opts( [ [ 'viewport', __( 'Viewport', 'wee-builder' ) ], [ 'page', __( 'Page', 'wee-builder' ) ] ] );
const DEVICE_LABELS = { desktop: __( 'Desktop', 'wee-builder' ), tablet: __( 'Tablet', 'wee-builder' ), mobile: __( 'Mobile', 'wee-builder' ) };

const CUSTOM_FIELDS = [
	[ 'opacity', __( 'Opacity', 'wee-builder' ), '%' ],
	[ 'scaleX', __( 'Scale X', 'wee-builder' ), '' ],
	[ 'scaleY', __( 'Scale Y', 'wee-builder' ), '' ],
	[ 'moveX', __( 'Move X', 'wee-builder' ), 'px' ],
	[ 'moveY', __( 'Move Y', 'wee-builder' ), 'px' ],
	[ 'moveZ', __( 'Move Z', 'wee-builder' ), 'px' ],
	[ 'rotateX', __( 'Rotate X', 'wee-builder' ), '°' ],
	[ 'rotateY', __( 'Rotate Y', 'wee-builder' ), '°' ],
	[ 'rotateZ', __( 'Rotate Z', 'wee-builder' ), '°' ],
	[ 'skewX', __( 'Skew X', 'wee-builder' ), '°' ],
	[ 'skewY', __( 'Skew Y', 'wee-builder' ), '°' ],
];

/** Plays one interaction on its element in the canvas (editor preview). */
export function previewInteraction( nodeId, ix ) {
	const frame = document.querySelector( 'iframe.wee-canvas__iframe' );
	const win = frame && frame.contentWindow;
	const doc = frame && frame.contentDocument;
	if ( ! win || ! doc || ! win.weeIx ) {
		return false;
	}
	const el = doc.querySelector( '[data-wee-id="' + nodeId + '"]' );
	return !! ( el && win.weeIx.preview( el, ix ) );
}

function NumberRow( { label, unit, min, max, step, value, onChange } ) {
	return (
		<Field
			field={ { type: 'number', label, unit, min, max, step } }
			value={ value }
			onChange={ onChange }
		/>
	);
}

function Details( { ix, set } ) {
	const scroll = ix.trigger === 'scroll';
	const custom = ix.effect === 'custom';
	const side = ( key ) => ( ix.custom && ix.custom[ key ] ) || {};
	const setSide = ( key, prop, v ) => set( { custom: { ...( ix.custom || {} ), [ key ]: { ...side( key ), [ prop ]: v } } } );
	return (
		<>
			<Field field={ { type: 'select', label: __( 'Trigger', 'wee-builder' ), options: TRIGGER_OPTIONS } } value={ ix.trigger } onChange={ ( v ) => set( { trigger: v } ) } />
			<Field field={ { type: 'select', label: __( 'Effect', 'wee-builder' ), options: EFFECT_OPTIONS } } value={ ix.effect } onChange={ ( v ) => set( { effect: v } ) } />
			{ ! custom ? (
				<>
					<Field field={ { type: 'choose', label: __( 'Type', 'wee-builder' ), options: TYPE_OPTIONS } } value={ ix.type } onChange={ ( v ) => set( { type: v || 'in' } ) } />
					<Field field={ { type: 'choose', label: __( 'Direction', 'wee-builder' ), options: DIRECTION_OPTIONS } } value={ ix.direction || '' } onChange={ ( v ) => set( { direction: v } ) } />
				</>
			) : (
				[ [ 'from', __( 'From', 'wee-builder' ) ], [ 'to', __( 'To', 'wee-builder' ) ] ].map( ( [ key, title ] ) => (
					<div key={ key } className="wee-ix-custom">
						<h4 className="wee-ix-custom__title">{ title }</h4>
						{ CUSTOM_FIELDS.map( ( [ prop, label, unit ] ) => (
							<NumberRow
								key={ prop }
								label={ label }
								unit={ unit }
								min={ CUSTOM[ prop ][ 0 ] }
								max={ CUSTOM[ prop ][ 1 ] }
								step={ prop.startsWith( 'scale' ) ? 0.1 : 1 }
								value={ side( key )[ prop ] }
								onChange={ ( v ) => setSide( key, prop, v ) }
							/>
						) ) }
					</div>
				) )
			) }
			{ scroll ? (
				<>
					<NumberRow label={ __( 'Start', 'wee-builder' ) } unit="%" min={ 0 } max={ 100 } value={ ix.start } onChange={ ( v ) => set( { start: v } ) } />
					<NumberRow label={ __( 'End', 'wee-builder' ) } unit="%" min={ 0 } max={ 100 } value={ ix.end } onChange={ ( v ) => set( { end: v } ) } />
					<Field field={ { type: 'choose', label: __( 'Relative to', 'wee-builder' ), options: RELATIVE_OPTIONS } } value={ ix.relative } onChange={ ( v ) => set( { relative: v || 'viewport' } ) } />
				</>
			) : (
				<>
					<Field field={ { type: 'choose', label: __( 'Repeat', 'wee-builder' ), options: REPEAT_OPTIONS.filter( ( o ) => o.value ) } } value={ ix.repeat || '' } onChange={ ( v ) => set( { repeat: v } ) } />
					{ ix.repeat === 'times' ? <NumberRow label={ __( 'Times', 'wee-builder' ) } min={ 1 } max={ 20 } value={ ix.times } onChange={ ( v ) => set( { times: v } ) } /> : null }
					{ ix.trigger === 'view' ? (
						<div className="wee-field">
							<SlideToggle label={ __( 'Replay each time it enters the view', 'wee-builder' ) } checked={ ix.replay === true } onChange={ ( v ) => set( { replay: v } ) } />
						</div>
					) : null }
					<NumberRow label={ __( 'Duration', 'wee-builder' ) } unit="ms" min={ 0 } max={ 10000 } step={ 50 } value={ ix.duration } onChange={ ( v ) => set( { duration: v } ) } />
					<NumberRow label={ __( 'Delay', 'wee-builder' ) } unit="ms" min={ 0 } max={ 10000 } step={ 50 } value={ ix.delay } onChange={ ( v ) => set( { delay: v } ) } />
				</>
			) }
			<Field field={ { type: 'select', label: __( 'Easing', 'wee-builder' ), options: EASING_OPTIONS } } value={ ix.easing } onChange={ ( v ) => set( { easing: v } ) } />
		</>
	);
}

function Settings( { ix, set } ) {
	return (
		<div className="wee-ix-devices">
			<h4 className="wee-ix-custom__title">{ __( 'Trigger on', 'wee-builder' ) }</h4>
			{ DEVICES.map( ( device ) => {
				const on = ix.devices.includes( device );
				return (
					<div className="wee-field" key={ device }>
						<SlideToggle
							label={ DEVICE_LABELS[ device ] }
							checked={ on }
							onChange={ ( v ) => {
								const next = DEVICES.filter( ( d ) => ( d === device ? v : ix.devices.includes( d ) ) );
								set( { devices: next.length ? next : [ device ] } );
							} }
						/>
					</div>
				);
			} ) }
		</div>
	);
}

export function InteractionsEditor( { node } ) {
	const dispatch = useDispatch();
	const list = Array.isArray( node.advanced && node.advanced.interactions ) ? node.advanced.interactions : [];
	const [ openIndex, setOpenIndex ] = useState( list.length ? 0 : -1 );
	const [ sub, setSub ] = useState( 'details' );
	const save = ( next ) => dispatch( updateAdvanced( node.id, { interactions: next } ) );
	const add = () => {
		if ( list.length < MAX_INTERACTIONS ) {
			save( [ ...list, defaultInteraction() ] );
			setOpenIndex( list.length );
			setSub( 'details' );
		}
	};
	const patch = ( index, p ) => save( list.map( ( item, i ) => ( i === index ? cleanInteraction( { ...item, ...p } ) : item ) ) );

	return (
		<div className="wee-ix-editor">
			<div className="wee-ix-editor__head">
				<span className="wee-ix-editor__title">{ __( 'Interactions', 'wee-builder' ) }</span>
				<button type="button" className="wee-ix-editor__add" aria-label={ __( 'Add interaction', 'wee-builder' ) } disabled={ list.length >= MAX_INTERACTIONS } onClick={ add }>
					{ uiIcon( 'plus' ) }
				</button>
			</div>
			<ul className="wee-ix-editor__list">
				{ list.map( ( ix, index ) => {
					const open = index === openIndex;
					return (
						<li key={ index } className={ 'wee-ix-item' + ( open ? ' is-open' : '' ) }>
							<div className="wee-ix-item__row">
								<button type="button" className="wee-ix-item__label" aria-expanded={ open ? 'true' : 'false' } onClick={ () => setOpenIndex( open ? -1 : index ) }>
									{ interactionLabel( ix ) }
								</button>
								<button type="button" className="wee-ix-item__btn" aria-label={ __( 'Play interaction', 'wee-builder' ) } onClick={ () => previewInteraction( node.id, ix ) }>
									<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" /></svg>
								</button>
								<button
									type="button"
									className="wee-ix-item__btn"
									aria-label={ __( 'Remove interaction', 'wee-builder' ) }
									onClick={ () => {
										save( list.filter( ( _, i ) => i !== index ) );
										setOpenIndex( -1 );
									} }
								>
									{ uiIcon( 'trash' ) }
								</button>
							</div>
							{ open ? (
								<div className="wee-ix-item__body">
									<div className="wee-ix-subtabs" role="tablist">
										{ [ [ 'details', __( 'Details', 'wee-builder' ) ], [ 'settings', __( 'Settings', 'wee-builder' ) ] ].map( ( [ key, label ] ) => (
											<button key={ key } type="button" role="tab" aria-selected={ sub === key ? 'true' : 'false' } className={ 'wee-ix-subtab' + ( sub === key ? ' is-active' : '' ) } onClick={ () => setSub( key ) }>
												{ label }
											</button>
										) ) }
									</div>
									{ sub === 'details' ? <Details ix={ ix } set={ ( p ) => patch( index, p ) } /> : <Settings ix={ ix } set={ ( p ) => patch( index, p ) } /> }
								</div>
							) : null }
						</li>
					);
				} ) }
			</ul>
		</div>
	);
}

export default InteractionsEditor;
